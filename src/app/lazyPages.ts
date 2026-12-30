import { lazy } from "react";

// Online pages pull in the Firebase SDK, so load them on demand to keep
// offline play lightweight.
export const CreateRoomPage = lazy(() =>
  import("@/presentation/pages/CreateRoomPage").then((m) => ({ default: m.CreateRoomPage })),
);

export const RoomPage = lazy(() =>
  import("@/presentation/pages/RoomPage").then((m) => ({ default: m.RoomPage })),
);
