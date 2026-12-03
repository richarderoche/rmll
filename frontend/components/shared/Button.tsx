import Link from 'next/link'

import {cn} from '@/lib/utils'
import {resolveHref} from '@/sanity/lib/utils'
import {NavItem} from '@/types'
import IconArrowRight from '../icons/IconArrowRight'
import IconArrowUpRight from '../icons/IconArrowUpRight'

interface ButtonProps {
  text?: string
  path?: string
  navItem?: NavItem
  style?: 'fill' | 'outline' | 'underline'
  width?: 'fit' | 'full'
  className?: string
  download?: boolean
  onClick?: () => void
  disabled?: boolean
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
    style === 'fill' &&
      'flex items-center py-button-y px-button-x bg-olive border-y-2 border-transparent border-dotted hover:bg-transparent hover:border-divider transition-colors duration-200 ease-gleasing',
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
          <ButtonInner text={buttonText} isExternal={isExternal ?? false} />
        ) : (
          buttonText
        )}
      </Link>
    )
  }

  return (
    <button type="button" className={buttonClasses} onClick={onClick} disabled={disabled}>
      <ButtonInner text={buttonText} isExternal={isExternal ?? false} />
    </button>
  )
}

export function ButtonInner({text, isExternal}: {text: string; isExternal?: boolean}) {
  return (
    <span className="flex items-center justify-between gap-[.6em] w-full">
      <span className="leading-none whitespace-nowrap center-caps group-hover:-translate-x-button-x transition-transform duration-200 ease-gleasing">
        {text}
      </span>
      {isExternal ? (
        <IconArrowUpRight className="size-button-icon group-hover:translate-x-button-x transition-transform duration-200 ease-gleasing" />
      ) : (
        <IconArrowRight className="size-button-icon group-hover:translate-x-button-x transition-transform duration-200 ease-gleasing" />
      )}
    </span>
  )
}
