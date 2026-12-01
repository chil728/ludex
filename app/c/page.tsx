import { PhoneController } from "@/components/controller/phone-controller";

export const dynamic = "force-dynamic";

export default function DefaultPhoneControllerPage() {
  return <PhoneController room="LOCAL" />;
}
