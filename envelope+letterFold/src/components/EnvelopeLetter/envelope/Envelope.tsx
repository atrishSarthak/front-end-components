import { ASSETS } from "../assets";

/** The envelope's paper layers. The letter sits between the back and front ones. */
export function Envelope() {
  return (
    <>
      <div className="li-table-shadow" aria-hidden="true" />

      <div className="li-envelope li-back" aria-hidden="true">
        <div className="li-envelope-paper li-paper" />
        <div className="li-liner li-paper" />
        <div className="li-mouth" />
      </div>

      <div className="li-envelope li-flap-layer" aria-hidden="true">
        <div className="li-flap">
          <div className="li-flap-face li-flap-front li-paper">
            <span className="li-emboss"><img src={ASSETS.emboss} alt="" /></span>
          </div>
          <div className="li-flap-face li-flap-inside li-paper" />
        </div>
      </div>

      <div className="li-envelope li-front" aria-hidden="true">
        <div className="li-side li-left li-paper" />
        <div className="li-side li-right li-paper" />
        <div className="li-pocket-shadow" />
        <div className="li-pocket li-paper" />
        <svg className="li-seams" viewBox="0 0 680 440" preserveAspectRatio="none" fill="none">
          <path d="M1 438 309 218Q340 199 371 218L679 438" stroke="#fffdf7" strokeOpacity=".8" />
          <path d="M1 435 309 215Q340 196 371 215L679 435" stroke="#87745b" strokeOpacity=".16" />
        </svg>
      </div>
    </>
  );
}
