interface Track {
  id: string
  title: string
  artists: string
  image?: string
  reason: string
}
export interface Discovery {
  queue: Track[]
  artists: { id: string, name: string, image?: string }[]
  partial: boolean
}
