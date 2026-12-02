import {
  NWS_GRID_X,
  NWS_GRID_Y,
  NWS_OFFICE,
  NWS_STATION_IDS,
  NWS_USER_AGENT,
} from '@/lib/weather/constants'

export type WeatherCondition = 'sunny' | 'partlyCloudy' | 'cloudy' | 'rainy' | 'snowy'

export type RanchWeather = {
  tempF: number
  condition: WeatherCondition
}

type NwsQuantity = {
  value?: number | null
  unitCode?: string
}

type NwsCloudLayer = {
  amount?: string | null
}

type NwsObservationResponse = {
  properties?: {
    textDescription?: string | null
    temperature?: NwsQuantity
    cloudLayers?: NwsCloudLayer[]
  }
}

type NwsHourlyForecastResponse = {
  properties?: {
    periods?: Array<{
      temperature?: number
      temperatureUnit?: string
      shortForecast?: string
    }>
  }
}

const REVALIDATE_SECONDS = 1800

function celsiusToFahrenheit(tempC: number): number {
  return (tempC * 9) / 5 + 32
}

export function textToCondition(text: string): WeatherCondition {
  const t = text.toLowerCase()

  if (/snow|blizzard|flurr/.test(t)) return 'snowy'
  if (/rain|shower|drizzle|thunder|storm/.test(t)) return 'rainy'
  if (/partly|mostly cloudy|mostly sunny/.test(t)) return 'partlyCloudy'
  if (/fog|haze|overcast|cloudy/.test(t)) return 'cloudy'
  if (/sunny|clear|fair/.test(t)) return 'sunny'

  return 'partlyCloudy'
}

function cloudAmountToCondition(amount: string): WeatherCondition | null {
  switch (amount.toUpperCase()) {
    case 'CLR':
    case 'SKC':
      return 'sunny'
    case 'FEW':
    case 'SCT':
      return 'partlyCloudy'
    case 'BKN':
    case 'OVC':
      return 'cloudy'
    default:
      return null
  }
}

function observationCondition(props: NonNullable<NwsObservationResponse['properties']>): WeatherCondition | null {
  const description = props.textDescription?.trim()
  if (description) return textToCondition(description)

  const amount = props.cloudLayers?.[0]?.amount
  if (amount) return cloudAmountToCondition(amount)

  return null
}

async function nwsFetch<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': NWS_USER_AGENT,
        Accept: 'application/geo+json',
      },
      next: {revalidate: REVALIDATE_SECONDS},
    })

    if (!res.ok) return null

    return (await res.json()) as T
  } catch {
    return null
  }
}

async function getHourlyForecastWeather(): Promise<RanchWeather | null> {
  const url = `https://api.weather.gov/gridpoints/${NWS_OFFICE}/${NWS_GRID_X},${NWS_GRID_Y}/forecast/hourly`
  const data = await nwsFetch<NwsHourlyForecastResponse>(url)
  const period = data?.properties?.periods?.[0]
  const temp = period?.temperature
  const shortForecast = period?.shortForecast?.trim()

  if (typeof temp !== 'number' || !shortForecast) return null

  return {
    tempF: period?.temperatureUnit === 'C' ? celsiusToFahrenheit(temp) : temp,
    condition: textToCondition(shortForecast),
  }
}

async function getHourlyForecastCondition(): Promise<WeatherCondition | null> {
  const weather = await getHourlyForecastWeather()
  return weather?.condition ?? null
}

export async function getRanchWeather(): Promise<RanchWeather | null> {
  let tempF: number | null = null
  let condition: WeatherCondition | null = null

  for (const stationId of NWS_STATION_IDS) {
    const url = `https://api.weather.gov/stations/${stationId}/observations/latest`
    const data = await nwsFetch<NwsObservationResponse>(url)
    const props = data?.properties
    if (!props) continue

    const tempC = props.temperature?.value
    if (typeof tempC === 'number' && tempF === null) {
      tempF = celsiusToFahrenheit(tempC)
    }

    if (!condition) {
      condition = observationCondition(props)
    }

    if (tempF !== null && condition) {
      return {tempF, condition}
    }
  }

  if (tempF !== null) {
    const forecastCondition = await getHourlyForecastCondition()
    if (forecastCondition) {
      return {tempF, condition: forecastCondition}
    }
    return {tempF, condition: 'partlyCloudy'}
  }

  return getHourlyForecastWeather()
}
