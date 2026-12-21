import { useEffect, useState } from 'react'
import type { Discovery } from './discovery'
import TrackQueue from './components/TrackQueue'
import TopArtists from './components/TopArtists'

const api = import.meta.env.PROD ? location.origin : 'http://' + location.hostname + ':8080'
const login = api + '/auth/spotify?redirectURI=' + encodeURIComponent(location.origin)
const button = 'inline-block rounded-full bg-green-300 px-5 py-3 font-semibold text-neutral-950 hover:bg-green-200'

export default function App() {
  const [data, setData] = useState<Discovery>()
  const [error, setError] = useState('')
  const [signedOut, setSignedOut] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(api + '/api/discover', {
          credentials: 'include', signal: controller.signal
        })
        if (response.status === 401) return setSignedOut(true)
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Spotify request failed.')
        setData(result)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message : 'Cannot reach the music server.')
        }
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])

  return (
    <main className="min-h-screen bg-neutral-950 text-white px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <header className="mb-10">
          <p className="text-green-300 font-bold tracking-widest text-xs uppercase">Spotify Tracker</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight my-4">Your next listen</h1>
          <p className="text-neutral-300">Explore collaborations and tracks from your top artists, outside your Spotify top tracks.</p>
        </header>
        {signedOut ? <a href={login} className={button}>Connect Spotify</a>
          : error ? <div role="alert">
            <p className="mb-4">{error}</p>
            <button className={button} onClick={() => { setError(''); setAttempt(n => n + 1) }}>Retry</button>
            <a className="ml-5 underline" href={login}>Reconnect Spotify</a>
          </div>
          : !data ? <p role="status">Looking for tracks on Spotify...</p>
          : <>
            {data.partial && <p role="status" className="text-amber-200 mb-4">Some artist searches failed. Showing available results.</p>}
            <TrackQueue queue={data.queue} />
            <TopArtists artists={data.artists} />
          </>}
      </div>
    </main>
  )
}
