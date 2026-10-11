import { LuSmartphone, LuHeadphones, LuWatch, LuLaptop, LuGamepad2 } from 'react-icons/lu';
export default function OurPurpose() {
  return (
    <section className="section">
      <div className="grid md:grid-cols-2 gap-8 pb-7 border-b border-[#dcc39c]">
        <div>
          <span className="block h-0.5 w-12 bg-gold mb-4" />
          <h2 className="text-[39px]!">
            Small upgrades.
            <br />A <span className="gold-text">clear purpose.</span>
          </h2>
        </div>
        <div className="md:border-l border-stone-200 md:pl-8 space-y-4 text-sm muted">
          <p>
            AB Collections brings together mobile accessories for the things you do every day—from
            charging and connecting to protecting your device.
          </p>
          <p>
            Whether you’re replacing a cable or building a complete setup, start with the details
            that matter: device fit, ports, power and product condition.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-5 mt-6">
        {[
          { title: 'Phones', icon: LuSmartphone },
          { title: 'Earphones', icon: LuHeadphones },
          { title: 'Watches', icon: LuWatch },
          { title: 'Laptops', icon: LuLaptop },
          { title: 'Gaming', icon: LuGamepad2 },
        ].map((i, n) => (
          <div className={`text-center ${n ? 'border-l border-[#e2ceb0]' : ''}`} key={i.title}>
            <i.icon className="mx-auto mb-2" size={25} />
            <span className="text-[10px]">{i.title}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
