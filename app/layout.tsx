import "./style.css";
export const metadata = { title: "InboxPilot · Kelvin Home Appliances" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
