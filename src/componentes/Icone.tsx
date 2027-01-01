// Material Symbols Rounded preenchidos, como no painel de sistemas, mas embutidos (sem CDN).
import accessibility_new from '@material-symbols/svg-500/rounded/accessibility_new-fill.svg?raw'
import account_circle from '@material-symbols/svg-500/rounded/account_circle-fill.svg?raw'
import logout from '@material-symbols/svg-500/rounded/logout-fill.svg?raw'
import add from '@material-symbols/svg-500/rounded/add-fill.svg?raw'
import remove from '@material-symbols/svg-500/rounded/remove-fill.svg?raw'
import exercise from '@material-symbols/svg-500/rounded/exercise-fill.svg?raw'
import stop_circle from '@material-symbols/svg-500/rounded/stop_circle-fill.svg?raw'
import cameraswitch from '@material-symbols/svg-500/rounded/cameraswitch-fill.svg?raw'
import directions_bike from '@material-symbols/svg-500/rounded/directions_bike-fill.svg?raw'
import directions_run from '@material-symbols/svg-500/rounded/directions_run-fill.svg?raw'
import location_on from '@material-symbols/svg-500/rounded/location_on-fill.svg?raw'
import video_file from '@material-symbols/svg-500/rounded/video_file-fill.svg?raw'
import air from '@material-symbols/svg-500/rounded/air-fill.svg?raw'
import airline_seat_flat from '@material-symbols/svg-500/rounded/airline_seat_flat-fill.svg?raw'
import bedtime from '@material-symbols/svg-500/rounded/bedtime-fill.svg?raw'
import spa from '@material-symbols/svg-500/rounded/spa-fill.svg?raw'
import arrow_back from '@material-symbols/svg-500/rounded/arrow_back-fill.svg?raw'
import chevron_right from '@material-symbols/svg-500/rounded/chevron_right-fill.svg?raw'
import local_fire_department from '@material-symbols/svg-500/rounded/local_fire_department-fill.svg?raw'
import skip_previous from '@material-symbols/svg-500/rounded/skip_previous-fill.svg?raw'
import arrow_forward from '@material-symbols/svg-500/rounded/arrow_forward-fill.svg?raw'
import balance from '@material-symbols/svg-500/rounded/balance-fill.svg?raw'
import check_circle from '@material-symbols/svg-500/rounded/check_circle-fill.svg?raw'
import close from '@material-symbols/svg-500/rounded/close-fill.svg?raw'
import deletar from '@material-symbols/svg-500/rounded/delete-fill.svg?raw'
import directions_walk from '@material-symbols/svg-500/rounded/directions_walk-fill.svg?raw'
import download from '@material-symbols/svg-500/rounded/download-fill.svg?raw'
import fitness_center from '@material-symbols/svg-500/rounded/fitness_center-fill.svg?raw'
import front_hand from '@material-symbols/svg-500/rounded/front_hand-fill.svg?raw'
import health_and_safety from '@material-symbols/svg-500/rounded/health_and_safety-fill.svg?raw'
import info from '@material-symbols/svg-500/rounded/info-fill.svg?raw'
import monitoring from '@material-symbols/svg-500/rounded/monitoring-fill.svg?raw'
import pause from '@material-symbols/svg-500/rounded/pause-fill.svg?raw'
import pets from '@material-symbols/svg-500/rounded/pets-fill.svg?raw'
import play_arrow from '@material-symbols/svg-500/rounded/play_arrow-fill.svg?raw'
import format_list_numbered from '@material-symbols/svg-500/rounded/format_list_numbered-fill.svg?raw'
import restart_alt from '@material-symbols/svg-500/rounded/restart_alt-fill.svg?raw'
import save from '@material-symbols/svg-500/rounded/save-fill.svg?raw'
import self_improvement from '@material-symbols/svg-500/rounded/self_improvement-fill.svg?raw'
import settings_accessibility from '@material-symbols/svg-500/rounded/settings_accessibility-fill.svg?raw'
import share from '@material-symbols/svg-500/rounded/share-fill.svg?raw'
import skip_next from '@material-symbols/svg-500/rounded/skip_next-fill.svg?raw'
import swap_horiz from '@material-symbols/svg-500/rounded/swap_horiz-fill.svg?raw'
import timer from '@material-symbols/svg-500/rounded/timer-fill.svg?raw'
import videocam from '@material-symbols/svg-500/rounded/videocam-fill.svg?raw'
import videocam_off from '@material-symbols/svg-500/rounded/videocam_off-fill.svg?raw'
import volume_off from '@material-symbols/svg-500/rounded/volume_off-fill.svg?raw'
import volume_up from '@material-symbols/svg-500/rounded/volume_up-fill.svg?raw'
import warning from '@material-symbols/svg-500/rounded/warning-fill.svg?raw'
import edit from '@material-symbols/svg-500/rounded/edit-fill.svg?raw'
import motion_sensor_active from '@material-symbols/svg-500/rounded/motion_sensor_active-fill.svg?raw'
import orthopedics from '@material-symbols/svg-500/rounded/orthopedics-fill.svg?raw'
import pulmonology from '@material-symbols/svg-500/rounded/pulmonology-fill.svg?raw'
import sports_gymnastics from '@material-symbols/svg-500/rounded/sports_gymnastics-fill.svg?raw'
import mapa from '@material-symbols/svg-500/rounded/map-fill.svg?raw'
import route from '@material-symbols/svg-500/rounded/route-fill.svg?raw'
import mobile from '@material-symbols/svg-500/rounded/mobile-fill.svg?raw'
import calendar_month from '@material-symbols/svg-500/rounded/calendar_month-fill.svg?raw'
import chevron_left from '@material-symbols/svg-500/rounded/chevron_left-fill.svg?raw'
import tune from '@material-symbols/svg-500/rounded/tune-fill.svg?raw'
import music_note from '@material-symbols/svg-500/rounded/music_note-fill.svg?raw'
import music_off from '@material-symbols/svg-500/rounded/music_off-fill.svg?raw'

const ICONES = {
  accessibility_new,
  account_circle,
  logout,
  add,
  remove,
  exercise,
  stop_circle,
  cameraswitch,
  directions_bike,
  directions_run,
  location_on,
  video_file,
  air,
  airline_seat_flat,
  bedtime,
  spa,
  arrow_back,
  arrow_forward,
  chevron_right,
  local_fire_department,
  skip_previous,
  balance,
  check_circle,
  close,
  delete: deletar,
  directions_walk,
  download,
  fitness_center,
  front_hand,
  health_and_safety,
  info,
  monitoring,
  pause,
  pets,
  play_arrow,
  format_list_numbered,
  restart_alt,
  save,
  self_improvement,
  settings_accessibility,
  share,
  skip_next,
  swap_horiz,
  timer,
  videocam,
  videocam_off,
  volume_off,
  volume_up,
  warning,
  edit,
  motion_sensor_active,
  orthopedics,
  pulmonology,
  sports_gymnastics,
  map: mapa,
  route,
  mobile,
  calendar_month,
  chevron_left,
  tune,
  music_note,
  music_off,
}

export type NomeIcone = keyof typeof ICONES

export function Icone({ nome, tamanho = 20 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <span
      className="icone"
      style={{ width: tamanho, height: tamanho }}
      aria-hidden="true"
      // SVGs vêm do pacote instalado, nunca de dados do usuário.
      dangerouslySetInnerHTML={{ __html: ICONES[nome] }}
    />
  )
}
