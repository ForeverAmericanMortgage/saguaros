import "./globals.css";
import Visits from "./Visits";
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}<Visits/></body></html>}
