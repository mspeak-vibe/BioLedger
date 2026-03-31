import { i } from "@instantdb/core";

const _schema = i.schema({
  entities: {
    $users: i.entity({
      email: i.string().unique().indexed(),
    }),
    profiles: i.entity({
      displayName: i.string().optional(),
      sex: i.string(),
      age: i.number(),
      heightFt: i.number(),
      heightIn: i.number(),
      annualSalary: i.number().optional(),
      goalTypesJson: i.string(),
      goalStartDate: i.string().optional(),
      currentWeightLb: i.number(),
      goalWeightLb: i.number(),
      timelineMonths: i.number(),
      lifestyle: i.string(),
      proteinPreference: i.string(),
      dailyMealPrepMinutes: i.number().optional(),
    }),
    meals: i.entity({
      title: i.string(),
      mealType: i.string().optional(),
      ingredientsJson: i.string(),
      servings: i.number(),
      macrosJson: i.string(),
      prepTimeMinutes: i.number().optional(),
      createdAt: i.string(),
    }),
    dailyMealLogs: i.entity({
      date: i.string().indexed(),
      mealKey: i.string(),
      servings: i.number(),
    }),
    dailyWorkoutLogs: i.entity({
      date: i.string().indexed(),
      workoutType: i.string(),
      calories: i.number(),
      minutes: i.number(),
    }),
  },
  links: {
    profileOwner: {
      forward: { on: "profiles", has: "one", label: "owner", required: true },
      reverse: { on: "$users", has: "one", label: "profile" },
    },
    mealOwner: {
      forward: { on: "meals", has: "one", label: "owner", required: true },
      reverse: { on: "$users", has: "many", label: "meals" },
    },
    dailyMealLogOwner: {
      forward: { on: "dailyMealLogs", has: "one", label: "owner", required: true },
      reverse: { on: "$users", has: "many", label: "dailyMealLogs" },
    },
    dailyWorkoutLogOwner: {
      forward: { on: "dailyWorkoutLogs", has: "one", label: "owner", required: true },
      reverse: { on: "$users", has: "many", label: "dailyWorkoutLogs" },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
