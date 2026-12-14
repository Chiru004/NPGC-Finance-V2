import { getCopyrightYear } from '../utils/formatters'

export default function Footer() {

  const year = getCopyrightYear()

  return (

    <footer className="app-footer">

      <div>

        <strong>NPGC Finance</strong>

      </div>

      <div>

        Nagarampalem Ganesh Committee

      </div>

      <div>

        Designed & Developed by <strong>DeviChirudeep</strong>

      </div>

      <div>

        © {year} DeviChirudeep. All rights reserved.

      </div>

    </footer>

  )

}