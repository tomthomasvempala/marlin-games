import { createBrowserRouter } from "react-router";
import { GamePage } from "@/presentation/pages/GamePage";
import { HomePage } from "@/presentation/pages/HomePage";
import { JoinRoomPage } from "@/presentation/pages/JoinRoomPage";
import { NotFoundPage } from "@/presentation/pages/NotFoundPage";
import { OfflineGamePage } from "@/presentation/pages/OfflineGamePage";
import { RouteErrorPage } from "@/presentation/pages/RouteErrorPage";
import { AppShell } from "./AppShell";
import { CreateRoomPage, RoomPage } from "./lazyPages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "play/:gameType", element: <GamePage /> },
      { path: "play/:gameType/offline", element: <OfflineGamePage /> },
      { path: "play/:gameType/online", element: <CreateRoomPage /> },
      { path: "join", element: <JoinRoomPage /> },
      { path: "room/:code", element: <RoomPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
