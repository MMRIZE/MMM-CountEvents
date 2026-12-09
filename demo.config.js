const config = {
  address: "localhost",
  port: 8080,
  language: "en",
  locale: "en-US",
  logLevel: ["INFO", "LOG", "WARN", "ERROR", "DEBUG"],
  modules: [
    {
      module: "MMM-CustomElementTime",
      config: {
        locale: "en-US"
      }
    },
    {
      module: "clock",
      position: "top_left"
    },
    {
      module: "MMM-CountEvents",
      position: "top_right",
      header: "Countdowns",
      config: {
        refresh: 1000,
        orderByTimeLeft: "asc",
        events: [
          {
            title: "New Year",
            targetTime: "2030-01-01",
            unit: "days"
          },
          {
            title: "Daily closing time",
            targetTime: "2026-01-01T17:00:00",
            repeat: "daily",
            unit: "hours"
          },
          {
            title: "Next Christmas",
            targetTime: "2026-12-25",
            repeat: "yearly",
            unit: "days"
          }
        ]
      }
    }
  ]
};

module.exports = config;
