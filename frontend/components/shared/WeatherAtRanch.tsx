import {getRanchWeather} from '@/lib/weather/nws'
import IconWeather from '../icons/IconWeather'

export default async function WeatherAtRanch() {
  const weather = await getRanchWeather()

  if (!weather) return null

  return (
    <div className="flex flex-col gap-y-3">
      <p className="flex flex-wrap items-center gap-x-[.45em] ts-h5">
        <span>At the Ranch</span>
        <span aria-hidden="true">
          <IconWeather condition={weather.condition} className="size-em relative top-[-.0625em]" />
        </span>
        <span>{Math.round(weather.tempF)}°</span>
      </p>
    </div>
  )
}
