/** O teste com o sensor e o número do app Saúde são só do iPhone. */
export const ehIphone = () => /iPhone/.test(navigator.userAgent)

/** No iPhone, o pedido do sensor só vale se sair direto de um toque: chame sem esperar nada antes. */
export function pedirSensor(): Promise<string> {
  const evento = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined
  if (!evento) return Promise.resolve('sem sensor')
  return evento.requestPermission ? evento.requestPermission().catch(() => 'denied') : Promise.resolve('granted')
}
