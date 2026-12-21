const FIELD_BORDER = {
  variant: { outline: 'ring-mm-field-border' },
}

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'violet',
      secondary: 'cyan',
      success: 'green',
      error: 'rose',
      neutral: 'zinc',
    },

    commandPalette: {
      slots: { item: 'cursor-pointer' },
    },

    button: {
      slots: {
        base: 'cursor-pointer rounded-lg font-semibold',
      },
      variants: {
        size: {
          md: { base: 'max-sm:py-2.5' },
          lg: { base: 'max-sm:py-2.5 max-sm:text-base' },
        },
      },
      compoundVariants: [
        { size: 'md', square: true, class: 'max-sm:p-2.5' },
        { size: 'lg', square: true, class: 'max-sm:p-3' },
        {
          color: 'primary',
          variant: 'solid',
          class:
            'bg-mm-violet-light dark:text-[#1a1033] hover:bg-violet-700 active:bg-violet-700 dark:hover:bg-mm-violet-light/85 dark:active:bg-mm-violet-light/85 disabled:bg-mm-violet-light aria-disabled:bg-mm-violet-light',
        },
        {
          color: 'primary',
          variant: 'soft',
          class: 'text-mm-violet-light',
        },
        {
          color: 'neutral',
          variant: 'soft',
          class:
            'text-toned bg-primary/8 hover:bg-primary/15 hover:text-mm-violet-light active:bg-primary/15 disabled:bg-primary/8 aria-disabled:bg-primary/8 outline-primary',
        },
        {
          color: 'neutral',
          variant: 'ghost',
          class:
            'text-toned hover:bg-primary/10 dark:hover:bg-primary/20 hover:text-mm-violet-light active:bg-primary/10 dark:active:bg-primary/20 outline-primary',
        },
        {
          color: 'error',
          variant: 'ghost',
          class: 'dark:hover:bg-error/20 dark:active:bg-error/20',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class:
            'ring-primary/25 text-default bg-transparent hover:bg-primary/8 hover:text-mm-violet-light active:bg-primary/8 disabled:bg-transparent aria-disabled:bg-transparent outline-primary focus-visible:ring-primary',
        },
        {
          color: 'neutral',
          variant: 'subtle',
          class:
            'ring-primary/20 text-default bg-primary/8 hover:bg-primary/15 hover:text-mm-violet-light active:bg-primary/15 disabled:bg-primary/8 aria-disabled:bg-primary/8 outline-primary focus-visible:ring-primary',
        },
      ],
    },

    input: {
      slots: { base: 'rounded-lg max-sm:text-base' },
      variants: FIELD_BORDER,
      defaultVariants: { size: 'lg' },
    },
    inputNumber: {
      slots: { base: 'rounded-lg max-sm:text-base' },
      variants: FIELD_BORDER,
      defaultVariants: { size: 'lg' },
    },
    inputMenu: {
      slots: { base: 'rounded-lg max-sm:text-base', content: 'bg-muted' },
      variants: FIELD_BORDER,
      defaultVariants: { size: 'lg' },
    },
    textarea: {
      slots: { base: 'rounded-lg max-sm:text-base' },
      variants: FIELD_BORDER,
      defaultVariants: { size: 'lg' },
    },
    select: {
      slots: {
        base: 'rounded-lg max-sm:text-base',
        content: 'rounded-lg bg-muted',
      },
      variants: FIELD_BORDER,
      defaultVariants: { size: 'lg' },
    },
    selectMenu: {
      slots: {
        base: 'rounded-lg max-sm:text-base',
        content: 'rounded-lg bg-muted',
      },
      variants: FIELD_BORDER,
      defaultVariants: { size: 'lg' },
    },

    alert: {
      compoundVariants: [
        {
          color: 'warning',
          variant: 'subtle',
          class: { root: 'text-mm-warning-text' },
        },
      ],
    },

    modal: {
      slots: { content: 'bg-muted ring ring-default shadow-2xl' },
      variants: {
        overlay: { true: { overlay: 'bg-slate-950/40 dark:bg-black/70' } },
      },
    },
    slideover: {
      slots: {
        overlay: 'bg-slate-950/40 dark:bg-black/70',
        content: 'bg-muted',
      },
    },
    popover: { slots: { content: 'bg-muted' } },
    dropdownMenu: {
      slots: { content: 'bg-muted', item: 'cursor-pointer' },
      variants: {
        active: {
          false: {
            item: 'data-highlighted:before:bg-primary/10 dark:data-highlighted:before:bg-primary/20 data-[state=open]:before:bg-primary/10 dark:data-[state=open]:before:bg-primary/20',
          },
        },
      },
      compoundVariants: [
        {
          color: 'error',
          active: false,
          class: {
            item: 'dark:data-highlighted:before:bg-error/20 dark:data-[state=open]:before:bg-error/20',
          },
        },
      ],
    },
    tooltip: { slots: { content: 'bg-muted' } },

    table: {
      slots: {
        base: 'w-full tabular-nums',
        thead: 'bg-mm-inset border-t border-default',
        th: 'px-4 py-2.5 first:ps-5 last:pe-5 text-(length:--text-caption) leading-(--text-caption--line-height) font-semibold text-muted',
        td: 'px-4 py-3 first:ps-5 last:pe-5',
        tbody:
          '[&>tr]:data-[selectable=true]:outline-primary [&>tr]:data-[selectable=true]:hover:bg-mm-inset-hover/60 [&>tr]:data-[selectable=true]:cursor-pointer [&>tr]:transition-[background-color] [&>tr:has(>td[colspan]:empty)]:hidden',
        empty: 'py-8 text-sm text-dimmed',
      },
    },

    card: {
      slots: {
        root: 'rounded-2xl shadow-mm',
      },
      variants: {
        variant: {
          outline: {
            root: 'bg-muted ring ring-default divide-y divide-default',
          },
        },
      },
    },

    tabs: {
      slots: {
        trigger:
          'font-semibold data-[state=active]:text-white dark:data-[state=active]:text-[#1a1033]',
      },
      variants: {
        size: {
          xs: { trigger: 'max-sm:px-3 max-sm:py-2 max-sm:text-sm' },
          md: { trigger: 'max-sm:py-2' },
          lg: { trigger: 'max-sm:py-2' },
        },
        variant: {
          pill: {
            list: 'bg-mm-inset rounded-lg',
            indicator: 'rounded-md shadow-xs',
          },
        },
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'pill',
          class: { indicator: 'bg-mm-violet-light' },
        },
      ],
    },

    sidebar: {
      slots: {
        root: '[--sidebar-width:16rem] [--sidebar-width-icon:4.25rem]',
        container: 'h-full bg-mm-sidebar',
        inner: 'divide-y-0',
        header: 'px-4 pt-5 pb-2 min-h-0',
        body: 'px-4 py-3 gap-5',
        footer: 'flex-col items-stretch gap-2.5 px-4 pb-4',
      },
    },

    navigationMenu: {
      slots: {
        list: 'flex flex-col gap-1',
        link: 'h-9 max-lg:h-11 max-lg:text-base py-0 px-2 gap-3 text-sm',
        linkLeadingIcon: 'size-5',
      },
      compoundVariants: [
        {
          variant: 'pill',
          active: false,
          disabled: false,
          class: {
            link: 'hover:before:bg-primary/8 hover:text-mm-violet-light',
            linkLeadingIcon: 'group-hover:text-mm-violet-light',
          },
        },
        {
          color: 'neutral',
          variant: 'pill',
          active: true,
          class: {
            link: 'text-mm-violet-light before:bg-primary/12',
            linkLeadingIcon:
              'text-mm-violet-light group-data-[state=open]:text-mm-violet-light',
          },
        },
      ],
    },
  },
})
