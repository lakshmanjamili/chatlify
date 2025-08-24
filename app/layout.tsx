import './globals.css'
import { ClerkProvider } from '@clerk/nextjs'

export const metadata = {
  title: 'Chatlabz.ai',
  description: 'Chatlabz.ai — embeddable AI chat widgets with leads, analytics, and RAG',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-950 text-neutral-100">
        <ClerkProvider>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}


