/* global module */

const config = {
  address: "0.0.0.0",
  ipWhitelist: [],
  language: "en",
  logLevel: ["INFO", "LOG", "WARN", "ERROR", "DEBUG"],
  modules: [
    {
      module: "clock",
      position: "middle_center"
    },
    {
      module: "MMM-Chores",
      position: "bottom_right",
      header: "Chores",
      config: {
        updateInterval: 60 * 1000,
        adminPort: 5003,
        settings: "unlocked",
        showDays: 3,
        showPast: true,
        hideCompletedFromPreviousDays: false,
        showDeleteOnMirror: false,
        dateFormatting: "yyyy-mm-dd",
        textMirrorSize: "medium",
        useAI: false,
        openaiApiKey: "",
        pushoverEnabled: false,
        pushoverApiKey: "",
        pushoverUser: "",
        login: false,
        users: [],
        showAnalyticsOnMirror: false,
        showCoinsOnMirror: true,
        showLevelOnMirror: true,
        showRedeemedRewards: true,
        usePointSystem: false,
        groupPerUserOnMirror: false,
        allowUnassignedTaskAssignmentOnMirror: false,
        leveling: {
          enabled: true,
          mode: "years",
          yearsToMaxLevel: 3,
          choresPerWeekEstimate: 4,
          choresToMaxLevel: 0
        },
        voiceAssistant: {
          enabled: false,
          language: null,
          continuous: false,
          interimResults: false,
          maxAlternatives: 1,
          ttsEnabled: false,
          ttsVoice: "default",
          ttsRate: 1,
          ttsPitch: 1,
          showTranscription: true,
          wakeWord: null
        }
      }
    }
  ]
};

/** ************* DO NOT EDIT THE LINE BELOW ***************/
if (typeof module !== "undefined") {
  module.exports = config;
}
