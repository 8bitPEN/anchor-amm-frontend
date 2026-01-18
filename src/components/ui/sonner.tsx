import { Toaster as Sonner, ToasterProps } from 'sonner'

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: 'cyber-toast bg-[rgb(var(--cyber-bg-card))] border-2 border-[rgb(var(--neon-green))]/30 shadow-[0_0_30px_rgba(0,255,170,0.15)] rounded-none font-mono-cyber',
          title: 'text-[rgb(var(--neon-green))] font-display-cyber font-bold tracking-wider',
          description: 'text-white/80',
          success: 'border-[rgb(var(--neon-green))]/50 shadow-[0_0_30px_rgba(0,255,170,0.2)]',
          error: 'border-[rgb(var(--neon-pink))]/50 shadow-[0_0_30px_rgba(255,0,110,0.2)]',
          warning: 'border-[rgb(var(--neon-orange))]/50 shadow-[0_0_30px_rgba(249,115,22,0.2)]',
          info: 'border-[rgb(var(--neon-cyan))]/50 shadow-[0_0_30px_rgba(0,230,255,0.2)]',
          actionButton: 'bg-[rgb(var(--neon-green))]/20 text-[rgb(var(--neon-green))] border border-[rgb(var(--neon-green))]/50 hover:bg-[rgb(var(--neon-green))]/30',
          cancelButton: 'bg-transparent text-[rgb(var(--neon-green))]/60 hover:text-[rgb(var(--neon-green))]',
          closeButton: 'bg-[rgb(var(--cyber-bg-elevated))] border-[rgb(var(--neon-green))]/30 text-[rgb(var(--neon-green))]/60 hover:text-[rgb(var(--neon-green))] hover:border-[rgb(var(--neon-green))]/60',
        },
      }}
      style={
        {
          '--normal-bg': 'rgb(var(--cyber-bg-card))',
          '--normal-text': 'rgb(var(--neon-green))',
          '--normal-border': 'rgba(0, 255, 170, 0.3)',
          '--success-bg': 'rgb(var(--cyber-bg-card))',
          '--success-text': 'rgb(var(--neon-green))',
          '--success-border': 'rgba(0, 255, 170, 0.5)',
          '--error-bg': 'rgb(var(--cyber-bg-card))',
          '--error-text': 'rgb(var(--neon-pink))',
          '--error-border': 'rgba(255, 0, 110, 0.5)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
