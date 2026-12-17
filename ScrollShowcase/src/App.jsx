import { ScrollShowcase } from "./components/ScrollShowcase"

const App = () => {
    return (
    <div>
        <header className="w-full h-screen bg-black text-white flex flex-col justify-center px-12 md:px-24 font-sans select-none">
            <span className="text-xs tracking-widest text-zinc-500 uppercase mb-3">
                Editorial Collection
            </span>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                Visual Showcase.
            </h1>
            <p className="text-zinc-500 text-sm mt-4 tracking-wide">
                Scroll down to view the projects.
            </p>
        </header>
        <ScrollShowcase />
        <footer className="w-full h-screen bg-black text-white flex flex-col justify-center items-center font-sans select-none border-t border-zinc-900">
            <h2 className="text-xl md:text-2xl font-medium tracking-tight text-zinc-300">
                Done.
            </h2>
        </footer>
    </div>
    )
}

export default App