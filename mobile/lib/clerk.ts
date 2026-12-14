import type { HandleSSOCallback as HandleSSOCallbackType } from "@clerk/react";

// `@clerk/expo` ships CommonJS and its ClerkProvider creates the Clerk context
// from the CommonJS build of `@clerk/react`. Importing `@clerk/react` with ESM
// syntax makes Metro load the ESM build instead, which creates a second context
// and makes every hook throw "can only be used within <ClerkProvider />".
// Requiring it here keeps both sides on the same module instance.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { HandleSSOCallback } = require("@clerk/react") as {
  HandleSSOCallback: typeof HandleSSOCallbackType;
};

export { HandleSSOCallback };
