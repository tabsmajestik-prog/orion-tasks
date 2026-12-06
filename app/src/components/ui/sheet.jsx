import * as React from 'react'
import { Dialog as SheetPrimitive } from 'radix-ui'
import { XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFrame } from './frame-portal'
function Sheet(props) { return <SheetPrimitive.Root data-slot="sheet" {...props} /> }
function SheetClose(props) { return <SheetPrimitive.Close data-slot="sheet-close" {...props} /> }
function SheetContent({ className, children, side = 'right', ...props }) {
  const frame = useFrame()
  return (
    <SheetPrimitive.Portal container={frame}>
      <SheetPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 absolute inset-0 z-50 bg-black/40" />
      <SheetPrimitive.Content data-slot="sheet-content" className={cn('bg-background data-[state=open]:animate-in data-[state=closed]:animate-out absolute z-50 flex flex-col gap-0 shadow-lg transition ease-in-out data-[state=closed]:duration-200 data-[state=open]:duration-300',
        side === 'right' && 'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full border-l', className)} {...props}>
        {children}
        <SheetPrimitive.Close className="ring-offset-background focus:ring-ring absolute top-4 right-4 rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100 hover:bg-secondary focus:ring-2 focus:outline-hidden cursor-pointer">
          <XIcon className="size-4" /><span className="sr-only">Закрыть</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}
function SheetHeader({ className, ...props }) { return <div data-slot="sheet-header" className={cn('flex flex-col gap-1.5 p-5 pr-12 border-b', className)} {...props} /> }
function SheetTitle({ className, ...props }) { return <SheetPrimitive.Title data-slot="sheet-title" className={cn('text-foreground font-semibold', className)} {...props} /> }
function SheetDescription({ className, ...props }) { return <SheetPrimitive.Description data-slot="sheet-description" className={cn('text-muted-foreground text-sm', className)} {...props} /> }
export { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetDescription }
