import {Undo2} from 'lucide-react'
import {defineField, defineType} from 'sanity'

const DESTINATION_TYPE_OPTIONS = [
  {title: 'Internal Page', value: 'internal'},
  {title: 'External URL', value: 'external'},
]

function isPlainPath(value: string | undefined) {
  if (!value) return 'Required'
  if (!value.startsWith('/')) return 'Path must start with / (e.g. "/help")'
  if (/[(){}:*+?\\]/.test(value)) {
    return 'Use an exact path only (no wildcards or special characters like : * ? +)'
  }
  if (/\s/.test(value)) return 'Path cannot contain spaces'
  return true
}

export default defineType({
  name: 'redirect',
  title: 'Redirects',
  type: 'document',
  icon: Undo2,
  fields: [
    defineField({
      name: 'deployNote',
      title: 'Important!',
      description:
        'Unlike simple content changes that are live when published, this redirect will not be live until published AND redeployed to Vercel. (See "Deploy" in the header menu)',
      type: 'note',
      options: {
        tone: 'caution',
      },
    }),
    defineField({
      name: 'fromPath',
      title: 'From',
      type: 'string',
      validation: (rule) => rule.required().custom(isPlainPath),
    }),
    defineField({
      name: 'destinationType',
      title: 'Destination type',
      type: 'string',
      options: {
        list: DESTINATION_TYPE_OPTIONS,
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'internal',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'to',
      title: 'To page',
      type: 'reference',
      to: [{type: 'home'}, {type: 'page'}, {type: 'newsletter'}],
      hidden: ({parent}) => parent?.destinationType !== 'internal',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as {destinationType?: string} | undefined
          if (parent?.destinationType === 'internal' && !value) {
            return 'Select a page or newsletter'
          }
          return true
        }),
    }),
    defineField({
      name: 'toUrl',
      title: 'To URL',
      type: 'url',
      description: 'Full external URL (e.g. "https://example.com/page")',
      hidden: ({parent}) => parent?.destinationType !== 'external',
      validation: (rule) =>
        rule.uri({scheme: ['http', 'https']}).custom((value, context) => {
          const parent = context.parent as {destinationType?: string} | undefined
          if (parent?.destinationType === 'external' && !value) {
            return 'Enter an external URL'
          }
          return true
        }),
    }),
    defineField({
      name: 'permanent',
      title: 'Permanent (Use with caution)',
      type: 'boolean',
      description:
        'If checked, will use the 308 status code which instructs clients/search engines to cache the redirect forever, if false will use the 307 status code which is temporary and is not cached.',
      initialValue: false,
    }),
  ],
  preview: {
    select: {
      from: 'fromPath',
      destinationType: 'destinationType',
      toTitle: 'to.title',
      toType: 'to._type',
      toSlug: 'to.slug.current',
      toUrl: 'toUrl',
    },
    prepare({from, destinationType, toTitle, toType, toSlug, toUrl}) {
      let destination = 'No destination'
      if (destinationType === 'external') {
        destination = toUrl || 'No URL'
      } else if (toType === 'home') {
        destination = '/'
      } else if (toType === 'newsletter') {
        destination = toSlug ? `/newsletters/${toSlug}` : toTitle || 'Newsletter'
      } else if (toSlug || toTitle) {
        destination = toSlug ? `/${toSlug}` : toTitle
      }

      return {
        title: from || 'No from path',
        subtitle: `↳ ${destination}`,
      }
    },
  },
})
