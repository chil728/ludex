import { PhoneController } from "@/components/controller/phone-controller";

export const dynamic = "force-dynamic";

export default async function RoomPhoneControllerPage({
  params,
}: {
  params: Promise<{ room: string }>;
}) {
  const { room } = await params;
  return <PhoneController room={room} />;
}
