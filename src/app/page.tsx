import { redirect } from "next/navigation";
import { appPath } from "../utils/appPath";

export default function Home() {
  redirect(appPath('/habitos/'));
}