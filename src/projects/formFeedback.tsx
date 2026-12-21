export function formItemFeedback(validation: string, hasError = false) {
  if (!validation) return { validateStatus: hasError ? ('error' as const) : undefined }
  return {
    validateStatus: 'error' as const,
    help: <span role="alert">{validation}</span>,
  }
}
