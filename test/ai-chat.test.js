const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const helper = fs.readFileSync(path.join(__dirname, "../node_helper.js"), "utf8");
const chatStart = helper.indexOf('app.post("/api/ai-chat",');
const chatEnd = helper.indexOf('app.post("/api/ai-generate",', chatStart);

function createChat({ choices, speechEnabled = true, people = [{ id: 7, name: "Alex" }] }) {
  const calls = [];
  const tasks = [];
  let handler;
  let saved = 0;
  let result;
  let status = 200;
  const context = {
    app: { post(route, _middleware, callback) {
      assert.equal(route, "/api/ai-chat");
      handler = callback;
    } },
    requireTaskWrite() {},
    self: { config: { openaiApiKey: "test-only" } },
    settings: { chatbotEnabled: true, chatbotTtsEnabled: speechEnabled, language: "sv" },
    openaiLoaded: true,
    people,
    tasks,
    coinStore: { rewards: [], peopleCoins: {} },
    OpenAI: class {
      chat = { completions: { create: async request => {
        calls.push(JSON.parse(JSON.stringify(request)));
        assert.ok(choices.length, "Unexpected extra completion");
        return { choices: [{ message: choices.shift() }] };
      } } };
    },
    autoAssignTaskPoints(task) { task.points = 3; },
    getLocalISO: () => "2027-01-03",
    saveData() { saved++; },
    Log: { error(...args) { throw new Error(args.join(" ")); } }
  };
  vm.runInNewContext(helper.slice(chatStart, chatEnd), context);
  return {
    calls, tasks,
    async send(message) {
      const res = {
        status(code) { status = code; return this; },
        json(value) { result = JSON.parse(JSON.stringify(value)); }
      };
      await handler({ body: { message }, user: { username: "Alex" } }, res);
      return { result, status, saved };
    }
  };
}

function assertLuna(calls) {
  for (const call of calls) {
    assert.equal(call.model, "gpt-6-luna");
    assert.equal(call.reasoning_effort, "none");
    assert.equal(call.max_completion_tokens, 512);
    assert.equal("max_tokens" in call, false);
  }
  assert.equal(calls[0].parallel_tool_calls, false);
  assert.equal(calls[0].tools[0].function.name, "create_task");
}

test("Swedish text reply works with speech enabled or disabled, without a cloud speech client", async () => {
  for (const speechEnabled of [true, false]) {
    const chat = createChat({ choices: [{ content: "Hej! Du har inga sysslor." }], speechEnabled });
    const { status, result, saved } = await chat.send("Vilka sysslor har jag?");
    assert.equal(status, 200);
    assert.deepEqual(result, { reply: "Hej! Du har inga sysslor.", audio: null, dataChanged: false });
    assert.equal(saved, 0);
    assert.equal(chat.calls.length, 1);
    assert.match(chat.calls[0].messages[0].content, /Respond in sv/);
    assertLuna(chat.calls);
  }
});

function createTaskMessage(personName) {
  return {
    role: "assistant", content: null,
    tool_calls: [{ id: "call_1", type: "function", function: {
      name: "create_task",
      arguments: JSON.stringify({ taskName: "Diska", personName, date: "2027-01-03" })
    } }]
  };
}

test("task creation uses Luna for the tool and follow-up, and signals the admin to refresh", async () => {
  const chat = createChat({ choices: [createTaskMessage("Alex"), { content: "Sysslan är skapad." }] });
  const { status, result, saved } = await chat.send("Alex ska diska den 3 januari.");
  assert.equal(status, 200);
  assert.deepEqual(result, { reply: "Sysslan är skapad.", audio: null, dataChanged: true });
  assert.equal(saved, 1);
  assert.equal(chat.tasks.length, 1);
  assert.equal(chat.tasks[0].assignedTo, 7);
  assert.equal(chat.tasks[0].name, "Diska");
  assert.equal(chat.calls.length, 2);
  assert.equal(chat.calls[1].messages.at(-1).tool_call_id, "call_1");
  assert.match(chat.calls[1].messages.at(-1).content, /Task created/);
  assertLuna(chat.calls);
});

test("unknown assignee does not create a task and uses Luna to explain the error", async () => {
  const chat = createChat({ choices: [createTaskMessage("Unknown"), { content: "Personen hittades inte." }] });
  const { status, result, saved } = await chat.send("Unknown ska diska.");
  assert.equal(status, 200);
  assert.deepEqual(result, { reply: "Personen hittades inte.", audio: null, dataChanged: false });
  assert.equal(saved, 0);
  assert.equal(chat.tasks.length, 0);
  assert.match(chat.calls[1].messages.at(-1).content, /not found/);
  assertLuna(chat.calls);
});

const admin = fs.readFileSync(path.join(__dirname, "../public/admin.js"), "utf8");
const speechStart = admin.indexOf("async function speakAiResponse(");
const speechEnd = admin.indexOf("function toggleAiChatListening()", speechStart);

async function speak({ enabled = true, supported = true, error = false, throws = false } = {}) {
  let spoken;
  let completed = 0;
  const window = supported ? { speechSynthesis: {
    cancel() {},
    speak(utterance) {
      if (throws) throw new Error("No voice available");
      spoken = utterance;
      if (error) utterance.onerror();
      else utterance.onend();
    }
  } } : {};
  const context = {
    window,
    aiChatTtsEnabled: enabled,
    ttsAudio: { volume: 0.8, pauseMs: 1 },
    DEFAULT_TTS_AUDIO: { pauseMs: 1 },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    resolveAiChatLocale: () => "sv-SE",
    clamp: (value, min, max) => Math.min(Math.max(value, min), max),
    waitMs: async () => {},
    console: { error() {} }
  };
  vm.runInNewContext(admin.slice(speechStart, speechEnd), context);
  await context.speakAiResponse("Hej!", null, () => { completed++; });
  return { window, spoken, completed };
}

test("browser speech reads the Swedish reply and releases listening", async () => {
  const { spoken, completed, window } = await speak();
  assert.equal(spoken.text, "Hej!");
  assert.equal(spoken.lang, "sv-SE");
  assert.equal(completed, 1);
  assert.equal(window.isAiSpeaking, false);
});

test("missing, disabled, or failed browser speech still completes the text reply", async () => {
  for (const options of [{ supported: false }, { enabled: false }, { error: true }, { throws: true }]) {
    const { completed, window } = await speak(options);
    assert.equal(completed, 1);
    assert.equal(window.isAiSpeaking, false);
  }
});
