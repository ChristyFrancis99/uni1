import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollRevealObserver } from "@/components/ScrollRevealObserver";
import { ScrollSequenceHero } from "@/components/ScrollSequenceHero";
import { SEQUENCE_FRAME_URLS } from "@/lib/sequence-frame-assets";

const studioName = "Uni Design";
const studioEmail = "hello@yourstudio.com";

const services = [
  {
    number: "01",
    title: "Architecture",
    description: "New homes and thoughtful alterations, shaped around light, site and daily life.",
    image: SEQUENCE_FRAME_URLS[12] ?? "",
    alt: "Contemporary home framed by its landscape",
  },
  {
    number: "02",
    title: "Interiors",
    description: "Calm, tactile rooms with a considered relationship between material and use.",
    image: SEQUENCE_FRAME_URLS[34] ?? "",
    alt: "Warm, natural interior with considered materials",
  },
  {
    number: "03",
    title: "Renovation",
    description: "A careful reworking of what is already there, making space for what comes next.",
    image: SEQUENCE_FRAME_URLS[55] ?? "",
    alt: "Renovated residence opening toward the garden",
  },
  {
    number: "04",
    title: "Spatial direction",
    description: "Early-stage guidance for the shape, feeling and potential of a place.",
    image: SEQUENCE_FRAME_URLS[73] ?? "",
    alt: "Architectural study of a calm, light-filled space",
  },
];

const projects = [
  {
    number: "01",
    title: "The threshold",
    type: "Balcony · An open edge",
    image: SEQUENCE_FRAME_URLS[41] ?? "",
    alt: "Warm evening light across a residential balcony",
  },
  {
    number: "02",
    title: "Room to gather",
    type: "Living · Shared space",
    image: SEQUENCE_FRAME_URLS[62] ?? "",
    alt: "A softly lit living room connected to the dining space",
  },
  {
    number: "03",
    title: "Light at rest",
    type: "Interior · Everyday rituals",
    image: SEQUENCE_FRAME_URLS[83] ?? "",
    alt: "Late sunlight falling across a quiet contemporary living room",
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Uni Design — Considered Architecture & Interiors" },
      {
        name: "description",
        content:
          "Uni Design is an independent architecture and interiors studio shaping thoughtful places for everyday life.",
      },
      { property: "og:title", content: "Uni Design — Considered Architecture & Interiors" },
      {
        property: "og:description",
        content:
          "An independent architecture and interiors studio shaping thoughtful places for everyday life.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  // Keep the active cards in the middle copy so the carousel can travel
  // smoothly in either direction before invisibly resetting at either edge.
  const [carouselIndex, setCarouselIndex] = useState(services.length);
  const [isCarouselResetting, setIsCarouselResetting] = useState(false);
  const [carouselOffset, setCarouselOffset] = useState(0);
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const selectedService = services[carouselIndex % services.length];

  useLayoutEffect(() => {
    const track = sliderTrackRef.current;
    const activeSlide = track?.children[carouselIndex] as HTMLElement | undefined;
    if (activeSlide) setCarouselOffset(activeSlide.offsetLeft);
  }, [carouselIndex]);
  const [activeProcess, setActiveProcess] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCarouselIndex((current) => current + 1);
    }, 3500);
    return () => window.clearInterval(interval);
  }, []);

  const goToService = (serviceIndex: number) => {
    const length = services.length;
    const candidates = [serviceIndex, serviceIndex + length, serviceIndex + length * 2];
    const target = candidates.reduce((best, candidate) =>
      Math.abs(candidate - carouselIndex) < Math.abs(best - carouselIndex) ? candidate : best
    );
    setCarouselIndex(target);
  };

  return (
    <main className="studio-site">
      <ScrollRevealObserver />
      <ScrollSequenceHero studioName={studioName} />

      <section className="studio-section studio-intro" id="studio">
        <div className="studio-section__inner">
          <div className="studio-intro__grid">
            <h2 className="studio-heading" data-reveal="up">
              More room
              <br />
              <em>to feel at home.</em>
            </h2>
            <div className="studio-intro__copy">
              <p className="studio-intro__lead" data-reveal="up" data-reveal-delay="1">
                A home is more than the lines around it. It is the light on the wall at four, the
                quiet between rooms, the ease of being there.
              </p>
              <p className="studio-intro__body" data-reveal="up" data-reveal-delay="2">
                {studioName} works across architecture and interiors to make those small, daily
                moments feel considered. Each project begins with listening to the place, and to
                the people who will call it theirs.
              </p>
              <a className="studio-text-link" href="#approach" data-reveal="up" data-reveal-delay="3">
                A way of working <ArrowDownRight aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="studio-philosophy" id="approach">
        <div className="studio-philosophy__image" data-reveal="image">
          <img
            src={SEQUENCE_FRAME_URLS[62] ?? ""}
            alt="Sunlit interior with a quiet connection between living and dining"
            loading="lazy"
          />
        </div>
        <div className="studio-philosophy__content">
          <h2 className="studio-philosophy__heading" data-reveal="up" data-reveal-delay="1">
            Space for the
            <br />
            <em>in-between.</em>
          </h2>
          <p className="studio-philosophy__copy" data-reveal="up" data-reveal-delay="2">
            We look for the connections that make a house feel whole: inside and outside, stillness
            and movement, the familiar and the new. Natural materials, clear lines and the quality
            of daylight do the quiet work.
          </p>
          <span className="studio-philosophy__note" data-reveal="up" data-reveal-delay="3">Light · Material · Rhythm</span>
        </div>
      </section>

      <section className="studio-section studio-services" id="services">
        <div className="studio-section__inner">
          <div className="studio-services__heading">
            <p className="studio-editorial-kicker" data-reveal="up">THOUGHTFUL BY DESIGN</p>
            <h2 className="studio-section-title" data-reveal="up" data-reveal-delay="1">Considered from<br />the outset.</h2>
            <p data-reveal="up" data-reveal-delay="2">From a first sketch to the last detail, each part of the process stays connected to the whole.</p>
          </div>
          <div className="studio-services__slider-layout">
            <div className="studio-services__slider-copy" aria-live="polite" data-reveal="up" data-reveal-delay="1">
              <p className="studio-editorial-kicker">{selectedService.number}</p>
              <h3 className="studio-services__selected-title" key={selectedService.title}>{selectedService.title}</h3>
              <p className="studio-services__intro" key={selectedService.description}>{selectedService.description}</p>
              <a className="studio-services__cta" href="#contact">
                <span>Know More</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
            <div className="studio-services__slider-viewport" aria-label="Explore our services" data-reveal="up" data-reveal-delay="2">
              <div
                className={`studio-services__slider-track${isCarouselResetting ? " is-resetting" : ""}`}
                ref={sliderTrackRef}
                style={{ transform: `translateX(-${carouselOffset}px)` }}
                onTransitionEnd={(event) => {
                  if (event.propertyName !== "transform") return;
                  const length = services.length;
                  if (carouselIndex < length || carouselIndex >= length * 2) {
                    setIsCarouselResetting(true);
                    setCarouselIndex(length + ((carouselIndex % length) + length) % length);
                    window.requestAnimationFrame(() => {
                      window.requestAnimationFrame(() => setIsCarouselResetting(false));
                    });
                  }
                }}
              >
                {[...services, ...services, ...services].map((service, trackIndex) => {
                  const index = trackIndex % services.length;
                  const active = trackIndex === carouselIndex;
                  return (
                    <button
                      className={`studio-services__slide${active ? " is-active" : ""}`}
                      key={`${service.number}-${trackIndex}`}
                      type="button"
                      aria-label={`View ${service.title}: ${service.description}`}
                      aria-pressed={active}
                      style={{ backgroundImage: `linear-gradient(180deg, rgba(17, 17, 15, 0.04) 20%, rgba(17, 17, 15, 0.7) 100%), url("${service.image}")` }}
                      onClick={() => goToService(index)}
                    >
                      <span className="studio-services__slide-top">
                        <span className="studio-services__slide-number">{service.number}</span>
                        <span className="studio-services__slide-arrow" aria-hidden="true"><ArrowUpRight /></span>
                      </span>
                      <span className="studio-services__slide-content">
                        <span className="studio-services__slide-title">{service.title}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="studio-services__slider-controls" aria-label="Service slider controls">
                <button className="studio-services__slider-prev" type="button" aria-label="Previous service" onClick={() => setCarouselIndex((current) => current - 1)}>
                  <ArrowLeft aria-hidden="true" />
                </button>
                <button className="studio-services__slider-next" type="button" aria-label="Next service" onClick={() => setCarouselIndex((current) => current + 1)}>
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="studio-section studio-principles" id="principles">
        <div className="studio-section__inner">
          <div className="studio-principles__heading">
            <p className="studio-editorial-kicker" data-reveal="up">THE DETAILS MAKE THE DIFFERENCE</p>
            <h2 className="studio-section-title" data-reveal="up" data-reveal-delay="1">Designed for the way<br /><em>life actually happens.</em></h2>
            <p className="studio-principles__intro" data-reveal="up" data-reveal-delay="2">Good design isn’t only what you notice at first glance. It’s what keeps working quietly, day after day.</p>
          </div>
          <div className="studio-principles__grid">
            <article className="studio-principle" data-reveal="up">
              <span className="studio-principle__number">01 / LIGHT</span>
              <h3>Let the daylight lead.</h3>
              <p>We consider how sunlight moves through a room, where shadows settle, and how openings connect the inside to the changing day.</p>
            </article>
            <article className="studio-principle" data-reveal="up" data-reveal-delay="1">
              <span className="studio-principle__number">02 / MATERIAL</span>
              <h3>Choose what lasts.</h3>
              <p>Honest materials, tactile finishes and a restrained palette bring warmth without asking for attention.</p>
            </article>
            <article className="studio-principle" data-reveal="up" data-reveal-delay="2">
              <span className="studio-principle__number">03 / PURPOSE</span>
              <h3>Make space matter.</h3>
              <p>Every threshold, corner and shared surface should earn its place by making everyday routines feel easier and more natural.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="studio-section studio-process" id="process">
        <div className="studio-section__inner studio-process__inner">
          <div className="studio-process__header">
            <div>
              <p className="studio-editorial-kicker" data-reveal="up">FROM FIRST THOUGHT TO FEELING AT HOME</p>
              <h2 className="studio-section-title" data-reveal="up" data-reveal-delay="1">A clear process.<br /><em>Room to discover.</em></h2>
            </div>
            <div className="studio-process__summary" data-reveal="up" data-reveal-delay="2">
              <p>Every project is different, but the best work comes from a shared understanding. We keep the process thoughtful, open and grounded in the way you want to live.</p>
              <a className="studio-text-link" href="#contact">Talk through your project <ArrowDownRight aria-hidden="true" /></a>
            </div>
          </div>
          <div className="studio-services__list studio-process__steps" aria-label="Our process">
            {[
              { number: "01", title: "Listen & understand", description: "We begin with your routines, priorities, site and aspirations — and the things that matter most to you.", image: SEQUENCE_FRAME_URLS[12] ?? "" },
              { number: "02", title: "Explore the possibilities", description: "Ideas take shape through layouts, material direction and conversations that help us find the right approach.", image: SEQUENCE_FRAME_URLS[34] ?? "" },
              { number: "03", title: "Resolve the details", description: "We bring the bigger picture and the smaller decisions together, keeping function, feeling and finish connected.", image: SEQUENCE_FRAME_URLS[55] ?? "" },
              { number: "04", title: "Make it yours", description: "The result is a considered place shaped around you — ready to become part of your everyday story.", image: SEQUENCE_FRAME_URLS[73] ?? "" },
            ].map((step, index) => (
              <button
                className={`studio-service${activeProcess === index ? " is-active" : ""}`}
                key={step.number}
                type="button"
                aria-pressed={activeProcess === index}
                data-reveal="up"
                data-reveal-delay={index > 0 ? String(index) : undefined}
                style={{ backgroundImage: `linear-gradient(90deg, rgba(17, 17, 15, 0.72), rgba(17, 17, 15, 0.22)), url("${step.image}")` }}
                onMouseEnter={() => setActiveProcess(index)}
                onFocus={() => setActiveProcess(index)}
                onClick={() => setActiveProcess(index)}
              >
                <span className="studio-process__number-circle" aria-label={`Step ${index + 1}`}>{index + 1}</span>
                <span className="studio-service__description">{step.description}</span>
                <span className="studio-service__title">{step.title}</span>
                <span className="studio-service__mark" aria-hidden="true"><ArrowRight /></span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="studio-section studio-work" id="work">
        <div className="studio-section__inner">
          <div className="studio-work__header">
            <div>
              <h2 className="studio-section-title" data-reveal="up">A study in living well.</h2>
            </div>
            <p className="studio-section-aside" data-reveal="up" data-reveal-delay="1">
              One residence, seen in changing light — from the first threshold to the quieter
              corners within.
            </p>
          </div>
          <div className="studio-work__grid">
            {projects.map((project, index) => (
              <article
                className="studio-project"
                key={project.number}
                data-reveal="up"
                data-reveal-delay={index > 0 ? String(index) : undefined}
              >
                <div
                  className="studio-project__image"
                  data-reveal="image"
                  data-reveal-delay={index > 0 ? String(index) : undefined}
                >
                  <img src={project.image} alt={project.alt} loading="lazy" />
                </div>
                <div className="studio-project__caption">
                  <div>
                    <h3 className="studio-project__title">{project.title}</h3>
                    <p className="studio-project__type">{project.type}</p>
                  </div>
                  <span className="studio-project__number">{project.number}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="studio-section studio-contact" id="contact">
        <div className="studio-contact__backdrop" aria-hidden="true" />
        <div className="studio-section__inner studio-contact__inner">
          <div className="studio-contact__content">
            <p className="studio-contact__eyebrow" data-reveal="up">LET’S MAKE SOMETHING MEANINGFUL</p>
            <h2 className="studio-contact__heading" data-reveal="up" data-reveal-delay="1">A place to begin.<br />A home to belong to.</h2>
            <p className="studio-contact__copy" data-reveal="up" data-reveal-delay="2">
              Whether you’re imagining a new home, rethinking a room, or ready to give an existing
              space a new chapter, we’d love to hear what you have in mind.
            </p>
            <div className="studio-contact__details" data-reveal="up" data-reveal-delay="3">
              <span>Thoughtful architecture</span>
              <span aria-hidden="true">·</span>
              <span>Considered interiors</span>
              <span aria-hidden="true">·</span>
              <span>Made around you</span>
            </div>
          </div>
          <div className="studio-contact__action" data-reveal="up" data-reveal-delay="2">
            <span className="studio-contact__note">Have a project in mind?</span>
            <p className="studio-contact__form-intro">Share a few details and we’ll be in touch.</p>
            <form
              className="studio-contact__form"
              onSubmit={(event) => {
                event.preventDefault();
                const formData = new FormData(event.currentTarget);
                const name = String(formData.get("name") ?? "").trim();
                const phone = String(formData.get("phone") ?? "").trim();
                const email = String(formData.get("email") ?? "").trim();
                const subject = encodeURIComponent("Project enquiry from " + name);
                const body = encodeURIComponent(
                  "Name: " + name + "\nPhone: " + phone + "\nEmail: " + email + "\n\nI'd like to discuss a project."
                );
                window.location.href = `mailto:${studioEmail}?subject=${subject}&body=${body}`;
              }}
            >
              <label className="studio-contact__field">
                <span>Name</span>
                <input name="name" type="text" autoComplete="name" placeholder="Your full name" required />
              </label>
              <label className="studio-contact__field">
                <span>Phone number</span>
                <input name="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" required />
              </label>
              <label className="studio-contact__field">
                <span>Email address</span>
                <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
              </label>
              <Button type="submit" variant="outline" size="lg" className="studio-contact__button">
                Start a conversation <ArrowUpRight aria-hidden="true" />
              </Button>
            </form>
            <a className="studio-contact__email" href={`mailto:${studioEmail}`}>{studioEmail}</a>
          </div>
        </div>
      </section>

      <footer className="studio-footer">
        <div className="studio-footer__top">
          <div className="studio-footer__statement" data-reveal="up">
            <a className="studio-footer__brand" href="#top">{studioName}</a>
            <p>Thoughtful architecture and interiors, shaped around the way you live.</p>
            <a className="studio-footer__social" href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
              <span className="studio-footer__social-mark" aria-hidden="true">in</span>
              Follow our studio
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
          <div className="studio-footer__links" data-reveal="up" data-reveal-delay="1">
            <div className="studio-footer__link-group">
              <span className="studio-footer__eyebrow">Explore</span>
              <a href="#top">Home</a>
              <a href="#studio">Studio</a>
              <a href="#services">Services</a>
              <a href="#principles">Design principles</a>
              <a href="#process">Our process</a>
              <a href="#work">Selected work</a>
            </div>
            <div className="studio-footer__link-group">
              <span className="studio-footer__eyebrow">Get in touch</span>
              <a href="#approach">Our approach</a>
              <a href="#process">How we work</a>
              <a href="#contact">Contact</a>
              <a href={`mailto:${studioEmail}`}>{studioEmail}</a>
            </div>
          </div>
          <a className="studio-footer__cta" href={`mailto:${studioEmail}?subject=Project%20enquiry`} data-reveal="fade" data-reveal-delay="2">
            <span className="studio-footer__cta-mark" aria-hidden="true">U</span>
            <span className="studio-footer__cta-copy">
              <strong>Have a project in mind?</strong>
              <small>Let’s make a place feel like yours.</small>
            </span>
            <span className="studio-footer__cta-button">Start a conversation <ArrowUpRight aria-hidden="true" /></span>
          </a>
        </div>
        <div className="studio-footer__wordmark" aria-label="Uni Design" data-reveal="up" data-reveal-delay="1">{studioName}</div>
        <div className="studio-footer__bottom" data-reveal="fade" data-reveal-delay="2">
          <span>© 2026 {studioName}. Architecture &amp; interiors for everyday life.</span>
        </div>
      </footer>
    </main>
  );
}