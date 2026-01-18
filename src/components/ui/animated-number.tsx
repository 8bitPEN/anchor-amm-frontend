import { memo, useMemo } from 'react'
import { cn } from '@/lib/utils'

interface AnimatedDigitProps {
  digit: number
  className?: string
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

const AnimatedDigit = memo(function AnimatedDigit({
  digit,
  className,
}: AnimatedDigitProps) {
  return (
    <span
      className={cn(
        'inline-block overflow-hidden h-[1em] relative align-top leading-none',
        className
      )}
    >
      <span
        className="inline-flex flex-col transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{
          transform: `translateY(${-digit * 10}%)`,
        }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="h-[1em] leading-none flex items-center justify-center"
            aria-hidden={d !== String(digit)}
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  )
})

interface AnimatedNumberProps {
  value: string
  className?: string
}

export const AnimatedNumber = memo(function AnimatedNumber({
  value,
  className,
}: AnimatedNumberProps) {
  const characters = useMemo(() => {
    return value.split('').map((char, index) => {
      const isDigit = /[0-9]/.test(char)
      return {
        char,
        isDigit,
        digit: isDigit ? parseInt(char, 10) : 0,
        key: `${index}-${isDigit ? 'digit' : 'static'}`,
      }
    })
  }, [value])

  return (
    <span
      className={cn('inline-flex items-center', className)}
      aria-label={value}
    >
      {characters.map(({ char, isDigit, digit, key }) =>
        isDigit ? (
          <AnimatedDigit key={key} digit={digit} />
        ) : (
          <span key={key} className="inline-block">
            {char}
          </span>
        )
      )}
    </span>
  )
})
