import { Toaster as Sonner } from 'sonner'
function Toaster(props) {
  return <Sonner className="toaster group" style={{ '--normal-bg': 'var(--foreground)', '--normal-text': 'var(--background)', '--normal-border': 'var(--foreground)' }} {...props} />
}
export { Toaster }
