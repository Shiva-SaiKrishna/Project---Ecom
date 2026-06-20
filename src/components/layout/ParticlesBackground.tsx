"use client";

import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

export default function ParticlesBackground() {
  const init = async (engine: any): Promise<void> => {
    await loadSlim(engine);
  };

  return (
    <ParticlesProvider init={init}>
      <div className="fixed inset-0 -z-10">
      <Particles
        id="tsparticles"
        options={{
          fullScreen: { enable: false },
          background: {
            color: {
              value: "transparent",
            },
          },
          fpsLimit: 60, // Ultra-smooth thunder movements
          interactivity: {
            detectsOn: "window",
            events: {
              onHover: {
                enable: true,
                mode: ["grab", "repulse"], // Grab draws thunder arcs to the cursor, repulse scatters them
              },
            },
            modes: {
              grab: {
                distance: 260, // Distance to draw a single cursor lightning bolt
                links: {
                  opacity: 0.95, // Near solid bold thunder connections
                },
              },
              repulse: {
                distance: 180, // Push radius
                duration: 0.4,
                factor: 250, // Powerful scatter force
                speed: 15,
                maxSpeed: 60,
              },
            },
          },
          particles: {
            color: {
              value: "#0050d1", // Dark blue color for thunders
            },
            links: {
              color: "#0050d1", // Dark blue lightning lines
              distance: 180, // Allow single thunders to stretch
              enable: true,
              opacity: 0.85, // Highly visible bold thunder links
              width: 4.5, // Extra bold thunder lines!
            },
            move: {
              direction: "none",
              enable: true,
              outModes: {
                default: "out",
              },
              random: true, // Erratic lightning motion
              speed: 3.5, // Faster, crackling movement speed
              straight: false,
            },
            number: {
              density: {
                enable: false, // Keep exact count across all screen sizes
              },
              value: 12, // Only 12 particles to ensure single thunders, not a bunch
            },
            opacity: {
              value: 0, // Particle nodes themselves are invisible (only thunders!)
            },
            shape: {
              type: "circle",
            },
            size: {
              value: 0, // Ensure no dot nodes are rendered
            },
          },
          detectRetina: true, // Crisp rendering
        }}
        className="w-full h-full"
      />
    </div>
    </ParticlesProvider>
  );
}
