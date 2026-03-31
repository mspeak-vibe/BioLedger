import type { InstantRules } from "@instantdb/core";

const entityPerms = {
  bind: {
    isOwner: "auth.id != null && auth.id in data.ref('owner.id')",
  },
  allow: {
    view: "isOwner",
    create: "isOwner",
    update: "isOwner",
    delete: "isOwner",
  },
} as const;

const rules = {
  attrs: {
    allow: {
      $default: "false",
    },
  },
  profiles: entityPerms,
  meals: entityPerms,
  dailyMealLogs: entityPerms,
  dailyWorkoutLogs: entityPerms,
} satisfies InstantRules;

export default rules;
