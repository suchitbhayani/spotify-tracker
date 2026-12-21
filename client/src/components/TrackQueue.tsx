import { useState } from 'react'
import type { Discovery } from '../discovery'

export default function TrackQueue({ queue }: Pick<Discovery, 'queue'>) {
  const [skipped, setSkipped] = useState<string[]>([])
  const picks = queue.filter(t => !skipped.includes(t.id)).slice(0, 5)

  return (
    <>
      <div className="flex items-center justify-between pb-3 border-b border-neutral-700">
        <h2 className="font-semibold">Picked for you</h2>
        {skipped.length > 0 && <button className="text-green-300" onClick={() => setSkipped(ids => ids.slice(0, -1))}>Undo skip</button>}
      </div>
      <div aria-live="polite">
        {picks.map(track => (
          <div key={track.id} className="flex items-center gap-3 sm:gap-5 border-b border-neutral-800 py-4">
            <a className="flex flex-1 min-w-0 items-center gap-3 sm:gap-5 group" href={'https://open.spotify.com/track/' + track.id} target="_blank" rel="noreferrer">
              {track.image && <img className="size-16 sm:size-20 object-contain" src={track.image} alt="" />}
              <div className="min-w-0">
                <h3 className="font-bold truncate group-hover:underline">{track.title}</h3>
                <p className="text-sm text-neutral-300 truncate">{track.artists}</p>
                <p className="text-xs text-neutral-400 mt-1">{track.reason}</p>
                <span className="text-xs text-green-300">Open in Spotify ↗</span>
              </div>
            </a>
            <button className="text-sm rounded-full border border-neutral-600 px-4 py-2 hover:border-white" aria-label={'Skip ' + track.title} onClick={() => setSkipped(ids => [...ids, track.id])}>Skip</button>
          </div>
        ))}
        {!picks.length && <p className="py-6">{skipped.length ? 'End of this queue.' : 'No matches yet. Try again after more listening on Spotify.'}</p>}
      </div>
      {skipped.length > 0 && <button className="mt-4 text-sm underline" onClick={() => setSkipped([])}>Reset queue</button>}
    </>
  )
}
