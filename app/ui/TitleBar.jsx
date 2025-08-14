import { cn } from '../utils'

export default function TitleBar({ children, className, ...props }) {
  return (
    <nav
      className={cn(
        'flex items-center bg-muted border-b dark:bg-background [-webkit-app-region:drag] pl-4 pr-3 h-12',
        className
      )}
      {...props}
    >
      <div className='w-24 pb-1 flex items-center'>
        <pear-ctrl></pear-ctrl>
      </div>

      {children}
    </nav>
  )
}
