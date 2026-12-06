import * as React from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFrame } from './frame-portal'
function Dialog(props) { return <DialogPrimitive.Root data-slot="dialog" {...props} /> }
function DialogClose(props) { return <DialogPrimitive.Close data-slot="dialog-close" {...props} /> }
function DialogContent({ className, children, ...props }) {
  const frame = useFrame()
  return (
    <DialogPrimitive.Portal container={frame}>
      <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 absolute inset-0 z-50 bg-black/40" />
      <DialogPrimitive.Content data-slot="dialog-content" className={cn('bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 absolute top-[50%] left-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 rounded-xl border p-6 shadow-lg duration-200', className)} {...props}>
        {children}
        <DialogPrimitive.Close className="ring-offset-background focus:ring-ring absolute top-4 right-4 rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100 hover:bg-secondary focus:ring-2 focus:outline-hidden cursor-pointer">
          <XIcon className="size-4" /><span className="sr-only">Закрыть</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
function DialogHeader({ className, ...props }) { return <div data-slot="dialog-header" className={cn('flex flex-col gap-2 text-left', className)} {...props} /> }
function DialogFooter({ className, ...props }) { return <div data-slot="dialog-footer" className={cn('flex flex-row justify-end gap-2', className)} {...props} /> }
function DialogTitle({ className, ...props }) { return <DialogPrimitive.Title data-slot="dialog-title" className={cn('text-lg leading-none font-semibold', className)} {...props} /> }
function DialogDescription({ className, ...props }) { return <DialogPrimitive.Description data-slot="dialog-description" className={cn('text-muted-foreground text-sm', className)} {...props} /> }
export { Dialog, DialogClose, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription }
