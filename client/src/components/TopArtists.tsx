import type { Discovery } from '../discovery'

export default function TopArtists({ artists }: Pick<Discovery, 'artists'>) {
  return (
    <>
      <h2 className="font-semibold mt-10 mb-5">Your top artists on Spotify</h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-5">
        {artists.map((artist, i) => (
          <a key={artist.id} href={'https://open.spotify.com/artist/' + artist.id} className="hover:underline">
            {artist.image && <img src={artist.image} alt="" className="aspect-square object-contain mb-2" />}
            <span className="text-neutral-400">{i + 1}. </span>{artist.name}
          </a>
        ))}
      </div>
    </>
  )
}
