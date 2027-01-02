import { WorkerEntrypoint } from "cloudflare:workers";

interface Question {
  messages: { content: string }[];
}

const SAME = [["غترة", "شماغ"]];
const SLOW = "سلحفاة";
const BROKEN = "خربان";

// what: stands in for the real model, so that a test costs nothing and always hears the same.
export default class extends WorkerEntrypoint {
  async run(_model: string, { messages }: Question) {
    const texts = (messages.at(-1)?.content ?? "").split("\n").map(line => line.replace(/^\d+\. /u, ""));
    if (texts.includes(BROKEN)) throw new Error("the free share of the day is used up");
    if (texts.includes(SLOW)) {
      await new Promise(resolve => {
        setTimeout(resolve, 6000);
      });
    }
    const same = SAME.map(group => group.map(text => texts.indexOf(text) + 1)).filter(group => !group.includes(0));
    return { choices: [{ message: { content: JSON.stringify({ same }) } }] };
  }
}
