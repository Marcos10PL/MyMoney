export default defineAppConfig({
  ui: {
    colors: {
      primary: 'violet',
      secondary: 'cyan',
      success: 'green',
      error: 'rose',
      neutral: 'zinc',
    },

    button: {
      slots: {
        base: 'cursor-pointer rounded-lg font-semibold',
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'solid',
          class:
            'dark:bg-mm-violet-light dark:text-[#1a1033] dark:hover:bg-mm-violet-light/85 dark:active:bg-mm-violet-light/85 dark:disabled:bg-mm-violet-light dark:aria-disabled:bg-mm-violet-light',
        },
        {
          color: 'neutral',
          variant: 'soft',
          class:
            'text-toned bg-primary/8 hover:bg-primary/15 hover:text-mm-violet-light active:bg-primary/15 disabled:bg-primary/8 aria-disabled:bg-primary/8 outline-primary/25',
        },
        {
          color: 'neutral',
          variant: 'ghost',
          class:
            'text-toned hover:bg-primary/10 hover:text-mm-violet-light active:bg-primary/10 outline-primary/25',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class:
            'ring-primary/25 text-default bg-transparent hover:bg-primary/8 hover:text-mm-violet-light active:bg-primary/8 disabled:bg-transparent aria-disabled:bg-transparent outline-primary/25 focus-visible:ring-primary',
        },
        {
          color: 'neutral',
          variant: 'subtle',
          class:
            'ring-primary/20 text-default bg-primary/8 hover:bg-primary/15 hover:text-mm-violet-light active:bg-primary/15 disabled:bg-primary/8 aria-disabled:bg-primary/8 outline-primary/25 focus-visible:ring-primary',
        },
      ],
    },

    input: { slots: { base: 'rounded-lg' } },
    inputNumber: { slots: { base: 'rounded-lg' } },
    inputMenu: { slots: { base: 'rounded-lg', content: 'bg-muted' } },
    textarea: { slots: { base: 'rounded-lg' } },
    select: { slots: { base: 'rounded-lg', content: 'rounded-lg bg-muted' } },
    selectMenu: { slots: { base: 'rounded-lg', content: 'rounded-lg bg-muted' } },

    modal: {
      slots: { content: 'bg-muted ring ring-default shadow-2xl' },
      variants: {
        overlay: { true: { overlay: 'bg-slate-950/40 dark:bg-black/70' } },
      },
    },
    slideover: {
      slots: { overlay: 'bg-slate-950/40 dark:bg-black/70', content: 'bg-muted' },
    },
    popover: { slots: { content: 'bg-muted' } },
    dropdownMenu: { slots: { content: 'bg-muted' } },
    tooltip: { slots: { content: 'bg-muted' } },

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
        trigger: 'font-semibold data-[state=active]:text-white dark:data-[state=active]:text-[#1a1033]',
      },
      variants: {
        variant: {
          pill: {
            list: 'bg-mm-inset rounded-lg',
            indicator: 'rounded-md shadow-xs dark:bg-mm-violet-light',
          },
        },
      },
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
        link: 'h-9 py-0 px-2 gap-3 text-sm',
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
