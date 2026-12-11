import type { Metadata } from "next";

import { ReceivedInvitations } from "@/components/workspaces/invitations/received-invitations";

export const metadata: Metadata = {
  title: "Invitations",
};

export default function InvitationsPage() {
  return <ReceivedInvitations />;
}
