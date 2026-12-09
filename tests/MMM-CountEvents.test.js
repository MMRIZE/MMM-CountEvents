const assert = require("node:assert/strict");
const { after, describe, test } = require("node:test");

let moduleDefinition;
global.Module = {
  register: (_name, definition) => {
    moduleDefinition = definition;
  },
};
global.config = { locale: "en" };
global.document = {
  createElement: () => ({
    classList: { add() {} },
    dataset: {},
  }),
};

require("../MMM-CountEvents.js");

const RealDate = Date;
let now = new RealDate("2026-01-15T12:00:00").valueOf();

global.Date = class extends RealDate {
  constructor(...arguments_) {
    super(...(arguments_.length > 0 ? arguments_ : [now]));
  }

  static now() {
    return now;
  }
};

after(() => {
  global.Date = RealDate;
});

function createInstance(orderByTimeLeft = null) {
  const instance = Object.create(moduleDefinition);
  instance.config = {
    ...moduleDefinition.defaults,
    orderByTimeLeft,
  };
  instance.updateDom = () => {};
  return instance;
}

describe("target times", () => {
  test("returns null for invalid target dates", () => {
    assert.equal(
      createInstance().getTargetTime({ targetTime: "not-a-date" }, now),
      null,
    );
  });

  test("finds the next daily occurrence", () => {
    const target = createInstance().getTargetTime(
      { targetTime: "2026-01-01T13:00:00", repeat: "daily" },
      now,
    );

    assert.equal(target.getFullYear(), 2026);
    assert.equal(target.getMonth(), 0);
    assert.equal(target.getDate(), 15);
    assert.equal(target.getHours(), 13);
  });
});

describe("event ordering", () => {
  const events = [
    { title: "past-week", targetTime: "2026-01-08" },
    { title: "future-week", targetTime: "2026-01-22" },
    { title: "past-day", targetTime: "2026-01-14" },
    { title: "invalid", targetTime: "not-a-date" },
  ];

  test("orders closest events first for asc", () => {
    const titles = createInstance("asc")
      .sortEvents(events, now)
      .map(({ title }) => title);

    assert.deepEqual(titles, [
      "past-day",
      "future-week",
      "past-week",
      "invalid",
    ]);
  });

  test("orders farthest events first for desc", () => {
    const titles = createInstance("desc")
      .sortEvents(events, now)
      .map(({ title }) => title);

    assert.deepEqual(titles, [
      "past-week",
      "future-week",
      "past-day",
      "invalid",
    ]);
  });

  test("keeps list order without a valid sort direction", () => {
    const sorted = createInstance().sortEvents(events, now);
    assert.deepEqual(sorted, events);
    assert.notEqual(sorted, events);
  });
});

describe("rendering", () => {
  test("skips invalid target dates", () => {
    const instance = createInstance();
    const result = instance.mmTime({
      ...moduleDefinition.defaults,
      targetTime: "not-a-date",
    });

    assert.equal(result, false);
  });

  test("updates the DOM order after a repeating event passes", () => {
    const instance = createInstance("asc");
    let updateCount = 0;
    instance.updateDom = () => {
      updateCount += 1;
    };
    const element = instance.mmTime({
      ...moduleDefinition.defaults,
      targetTime: "2026-01-01T13:00:00",
      repeat: "daily",
    });

    now = new RealDate("2026-01-15T14:00:00").valueOf();
    element.onPassed();

    assert.equal(updateCount, 1);
    assert.equal(element.time.getFullYear(), 2026);
    assert.equal(element.time.getMonth(), 0);
    assert.equal(element.time.getDate(), 16);
    assert.equal(element.time.getHours(), 13);
  });
});
