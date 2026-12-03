import Link from 'next/link'

import {cn} from '@/lib/utils'
import {resolveHref} from '@/sanity/lib/utils'
import {NavItem} from '@/types'
import IconArrowRight from '../icons/IconArrowRight'
import IconArrowUpRight from '../icons/IconArrowUpRight'
import IconClose from '../icons/IconClose'

interface ButtonProps {
  text?: string
  path?: string
  navItem?: NavItem
  style?: 'fill' | 'popup' | 'underline'
  width?: 'fit' | 'full'
  className?: string
  download?: boolean
  onClick?: () => void
  disabled?: boolean
  showPopup?: boolean
}

export default function Button(props: ButtonProps) {
  const {
    text,
    path,
    navItem,
    style = 'fill',
    width = 'full',
    className,
    download,
    onClick,
    disabled,
    showPopup,
  } = props
  let href: string | undefined = ''
  let buttonText: string | undefined = ''

  if (navItem) {
    const {page, title, url, anchorLink} = navItem
    href = page ? resolveHref(page.type, page.slug, anchorLink) : (url ?? undefined)
    buttonText = title || page?.title || ''
  } else {
    href = path || ''
    buttonText = text || ''
  }

  const isExternal = href?.startsWith('http')

  const buttonClasses = cn(
    'ts-h5 group',
    (style === 'fill' || style === 'popup') &&
      'flex items-center py-button-y px-button-x bg-olive border-y-2 border-transparent',
    style === 'fill' &&
      'flex items-center py-button-y px-button-x bg-olive border-y-2 border-transparent border-dotted hover:bg-transparent hover:border-divider transition-colors duration-200 ease-gleasing',
    style === 'popup' && '',
    style === 'underline' && 'ts-h5 inline-link py-[.2em] inline-flex',
    width === 'full' && style !== 'underline' ? 'w-full' : 'w-fit',
    className,
  )

  if (href) {
    return (
      <Link
        href={href || ''}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className={buttonClasses}
        download={download}
      >
        {style !== 'underline' ? (
          <ButtonInner
            text={buttonText}
            isExternal={isExternal ?? false}
            style={style}
            showPopup={showPopup}
          />
        ) : (
          buttonText
        )}
      </Link>
    )
  }

  return (
    <button type="button" className={buttonClasses} onClick={onClick} disabled={disabled}>
      <ButtonInner
        text={buttonText}
        isExternal={isExternal ?? false}
        style={style}
        showPopup={showPopup}
      />
    </button>
  )
}

export function ButtonInner({
  text,
  isExternal,
  style,
  showPopup,
}: {
  text: string
  isExternal?: boolean
  style?: 'fill' | 'popup' | 'underline'
  showPopup?: boolean
}) {
  return (
    <span className="flex items-center justify-between gap-[.6em] w-full">
      <span
        className={cn(
          'leading-none whitespace-nowrap center-caps',
          style !== 'popup' &&
            'group-hover:-translate-x-button-x transition-transform duration-200 ease-gleasing',
        )}
      >
        {text}
      </span>
      {style === 'popup' ? (
        <IconClose
          className={cn(
            'size-button-icon transition-transform duration-200 ease-gleasing',
            !showPopup && 'rotate-45',
          )}
        />
      ) : isExternal ? (
        <IconArrowUpRight className="size-button-icon group-hover:translate-x-button-x transition-transform duration-200 ease-gleasing" />
      ) : (
        <IconArrowRight className="size-button-icon group-hover:translate-x-button-x transition-transform duration-200 ease-gleasing" />
      )}
    </span>
  )
}
