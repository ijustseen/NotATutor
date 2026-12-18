import { chromium } from "playwright-core";
import { zipSync, strToU8 } from "fflate";
import assert from "node:assert/strict";
import { pitch, perfect, water } from "./fixtures";
function pdf() {
  const stream =
    "BT /F1 14 Tf 40 700 Td (Evaporation: Water becomes vapor in warm air.) Tj ET";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let doc = "%PDF-1.4\n";
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  objs.forEach((obj, i) => {
    xref += String(doc.length).padStart(10, "0") + " 00000 n \n";
    doc += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  return Buffer.from(
    doc +
      xref +
      "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
      doc.length +
      "\n%%EOF",
  );
}
async function check() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.setDefaultTimeout(12000);
    const click = (name: string) =>
      p.getByRole("button", { name, exact: true }).click();
    const fits = () =>
      p.evaluate(
        () =>
          document.documentElement.scrollHeight <= innerHeight &&
          document.documentElement.scrollWidth <= innerWidth,
      );
    await p.goto(process.env.TEST_URL ?? "http://127.0.0.1:3218/");
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: ".next/home.png" });
    assert(await fits());
    await p.getByText("Teach the student", { exact: false }).last().click();
    await p.waitForURL("**/demo");
    await p.waitForLoadState("networkidle");
    await p.screenshot({ path: ".next/demo.png" });
    assert(await fits());
    assert.equal(await p.locator(".demo").count(), 0);
    await p.route("**/api/**", (route) => route.abort());
    const docx = zipSync({
      "word/document.xml": strToU8(
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
          water
            .map((line) => "<w:p><w:r><w:t>" + line + "</w:t></w:r></w:p>")
            .join("") +
          "</w:body></w:document>",
      ),
    });
    const pick = async (name: string, buffer: Buffer) => {
      await p
        .locator("input[type=file]")
        .setInputFiles({ name, buffer, mimeType: "application/octet-stream" });
      await click("Start lesson");
      await p.locator(".demo, .choose [role=alert]").first().waitFor();
      if (await p.locator(".choose [role=alert]").count())
        throw new Error(
          await p.locator(".choose [role=alert]").first().innerText(),
        );
      await p.locator(".material-gate").waitFor({ state: "detached" });
    };

    const viaHome = async () => {
      await p.locator(".home-link").click();
      await p.locator(".home").waitFor();
      await p.getByText("Teach the student", { exact: false }).last().click();
      await p.locator(".material-gate").waitFor();
      assert.equal(await p.locator(".demo").count(), 0);
    };
    const nodes = p.locator("[data-node]"),
      links = p.locator("[data-link]");
    for (const [file, buffer, count] of [
      ["notes.pdf", pdf(), 1],
      ["notes.docx", Buffer.from(docx), 3],
      ["notes.md", Buffer.from(water.join("\n")), 3],
    ] as const) {
      await pick(file, buffer);
      assert.equal(await nodes.count(), 0);
      assert.equal(await p.locator(".quick").count(), 0);
      await p.getByText("Idea 1 of " + count).waitFor();
      assert((await p.locator(".idea").innerText()).includes("Evaporation"));
      console.log(file, count);
      await viaHome();
    }
    const send = async (text: string) => {
      await p.locator("textarea").fill(text);
      await click("Send");
      await p
        .locator("textarea:enabled, .ready button:enabled")
        .first()
        .waitFor();
    };
    await pick("follow.txt", Buffer.from(water.join("\n")));
    assert.equal(await nodes.count(), 0);
    assert.equal(await links.count(), 0);
    await send("a gas");
    await p.getByText("Skip follow-up").waitFor();
    assert.equal(await nodes.count(), 1);
    assert.equal(await links.count(), 0);
    await p.locator("textarea").fill("draft");
    await p.reload({ waitUntil: "networkidle" });
    await p.getByText("Skip follow-up").waitFor();
    assert.equal(await p.locator("textarea").inputValue(), "draft");
    assert.equal(await nodes.count(), 1);
    await send("Hot water turns into water vapor.");
    assert.equal(await nodes.count(), 2);
    assert.equal(await links.count(), 1);
    await p.waitForTimeout(1000);
    await p.screenshot({ path: ".next/detail.png" });
    await click("Skip this idea");
    assert.equal(await nodes.count(), 2);
    await viaHome();
    const large = Array.from(
      { length: 23 },
      (_, i) =>
        "Term " +
        i +
        ": notes on subject " +
        i +
        " and concept " +
        (i + 1) +
        ".",
    ).join("\n");
    await pick("large.txt", Buffer.from(large));
    assert.equal(await nodes.count(), 0);
    for (let i = 0; i < 12; i++)
      await send(
        "Term " + i + " is a new idea connected to Term " + (i - 1) + ".",
      );
    assert.equal(await nodes.count(), 12);
    await click("Zoom in");
    await click("Zoom out");
    await p.getByText("Idea 13 of 23").waitFor();
    await p.waitForTimeout(700);
    assert(
      await p.locator('[data-node="n11"]').evaluate((n) => {
        const area = n.closest(".map-scroll")!.getBoundingClientRect(),
          point = n.getBoundingClientRect();
        return (
          point.left + point.width / 2 >= area.left &&
          point.left + point.width / 2 <= area.right &&
          point.top + point.height / 2 >= area.top &&
          point.top + point.height / 2 <= area.bottom
        );
      }),
    );
    console.log("Large text: 23 topics, zoom and auto-scroll");
    await viaHome();

    await click("Start quick demo");
    await p.locator(".material-gate").waitFor({ state: "detached" });
    assert.equal(await p.locator(".quick button").count(), 2);
    await p.screenshot({ path: ".next/quick.png" });
    await p.evaluate(`window.SpeechRecognition=class {
      start(){this.onresult({results:[[{transcript:"проверка"}]]});this.onend()}
      abort(){}
    }`);
    await click("Dictate answer");
    assert.equal(await p.locator("textarea").inputValue(), "проверка");
    await p.locator("textarea").fill("");
    await p.locator(".quick button").first().click();
    await p.locator(".recall").waitFor();
    assert.match(await p.locator(".recall").innerText(), /prediction errors/);
    await p.locator(".quick button").first().click();
    await p.getByText("Idea 3 of 4").waitFor();
    assert.match(await p.locator(".idea").innerText(), /minimum/i);
    assert.equal(await nodes.count(), 2);
    assert.equal(await p.locator("[data-grade]").count(), 0);
    await p.context().setOffline(false);
    await viaHome();
    await click("Start quick demo");
    await p.locator(".material-gate").waitFor({ state: "detached" });
    await p.getByText("Idea 1 of 4").waitFor();
    assert.equal(await nodes.count(), 0);
    await p.reload({ waitUntil: "networkidle" });
    await p.getByText("Idea 1 of 4").waitFor();
    for (const choice of [0, 1, 1, 0])
      await p.locator(".quick button").nth(choice).click();
    await click("Send to the exam");
    await p.getByText("Question 1 of 4").waitFor();
    await viaHome();
    await click("Start quick demo");
    await p.locator(".material-gate").waitFor({ state: "detached" });
    await p.getByText("Idea 1 of 4").waitFor();
    assert.equal(await nodes.count(), 0);
    await viaHome();

    for (const lines of [pitch, perfect, water]) {
      if (lines === water)
        await pick("notes.txt", Buffer.from(water.join("\n")));
      else await pick("gradient.txt", Buffer.from(perfect.join("\n\n")));
      await p.locator(".material-gate").waitFor({ state: "detached" });
      assert(await fits());
      await p.screenshot({ path: ".next/lesson.png" });
      await p.locator(".student").hover();
      assert.equal(
        await p
          .locator(".student .avatar")
          .evaluate((el) => getComputedStyle(el).filter),
        "none",
      );
      await p.locator(".student").click({ position: { x: 50, y: 55 } });
      await p.locator(".squint").waitFor();
      assert.equal(await p.locator(".impact").count(), 1);
      await p.waitForTimeout(100);
      await p.screenshot({ path: ".next/hit.png" });
      await p.setViewportSize({ width: 390, height: 844 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: ".next/mobile.png", fullPage: true });
      await p.setViewportSize({ width: 1280, height: 720 });
      assert.equal(await nodes.count(), 0);
      assert.equal(await links.count(), 0);
      const lessonPrompts = [];
      let taught = 0;
      for (const line of lines) {
        lessonPrompts.push(await p.locator(".idea").innerText());
        await send(line);
        if (line !== "skip") taught++;
        assert.equal(await nodes.count(), taught);
        if (await p.getByText("Skip follow-up").count()) {
          const count = await nodes.count();
          await send(line);
          assert.equal(await nodes.count(), count);
        }
      }
      assert.equal(await nodes.count(), taught);
      if (lines === perfect) {
        assert((await links.count()) > 0);
        await p.waitForTimeout(1000);
        await p.screenshot({ path: ".next/graph.png" });
      }
      assert.equal(await p.locator("[data-grade]").count(), 0);
      await p.waitForTimeout(650);
      await p.locator('[data-node="n0"]').click();
      assert((await p.locator(".recall").innerText()).includes(lines[0]));
      await click("Send to the exam");
      assert(
        !lessonPrompts.includes(await p.locator(".exam-slip h2").innerText()),
      );
      await click("Pause");
      await p.waitForTimeout(1400);
      assert(await p.getByText("Minion is thinking…").isVisible());
      await click("Resume");
      await p.locator(".exam-slip .row").waitFor();
      await click("Pause");
      assert.equal(await p.locator("[data-grade]").count(), 1);
      if (lines === water) {
        await p.context().setOffline(false);
        await p.reload({ waitUntil: "networkidle" });
        await p.getByText("Resume").waitFor();
        assert.equal(await p.locator("[data-grade]").count(), 1);
      }
      await p.screenshot({ path: ".next/exam.png" });
      await p.waitForTimeout(2650);
      assert(await p.getByText("Question 1 of", { exact: false }).isVisible());
      for (let i = 0; i < lines.length * 2 - 1; i++) await click("Next");
      const score = await p.locator(".score").innerText();
      assert.equal(score, lines === pitch ? "38%" : "100%");
      await p
        .locator(lines === pitch ? ".hammer .mallet" : ".celebrate")
        .waitFor();
      await p.waitForTimeout(1000);
      await p.screenshot({ path: ".next/report.png" });
      const box = await p.locator(".student").boundingBox();
      await p.locator(".student").hover();
      assert.deepEqual(await p.locator(".student").boundingBox(), box);
      assert.equal(await p.locator(".marked").count(), lines.length);
      if (lines === water) {
        await p.reload({ waitUntil: "networkidle" });
        await p.locator(".score").waitFor();
      }
      await click("View material");
      if (lines === water)
        assert.equal(
          await p.locator(".reader a").getAttribute("download"),
          "notes.txt",
        );
      assert(
        (await p.locator("dialog article").innerText()).includes(lines[0]),
      );
      await click("← Report");
      console.log("Offline result", score);
      await click("Agent debug");
      await click("Close");
      await click("Show QR code");
      const qr = p.locator(".qr-modal");
      assert.equal(
        await qr.locator("a").getAttribute("href"),
        "https://not-a-tutor.vercel.app/demo",
      );
      await qr.locator("img").evaluate((img: HTMLImageElement) => img.decode());
      await p.screenshot({ path: ".next/qr.png" });
      await click("Close QR code");
      if (lines === water) await viaHome();
      else await click("Try again");
      assert.equal(await nodes.count(), 0);
      assert.equal(await links.count(), 0);
    }
  } finally {
    await browser.close();
  }
}
check();
