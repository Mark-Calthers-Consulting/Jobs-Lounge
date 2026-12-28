import Image from 'next/image'
import Link from 'next/link'
import {
  PiArrowDownBold,
  PiArrowRight,
  PiArrowUpRightBold,
  PiArticle,
  PiBriefcase,
  PiCheckBold,
  PiGlobeHemisphereWest,
  PiMagnifyingGlass,
  PiPlus,
  PiShieldCheck,
  PiTarget,
  PiUsers,
} from 'react-icons/pi'

import Footer from '@/components/Footer'

import EmployerClosingStatement from './EmployerClosingStatement'
import EmployerNavigation from './EmployerNavigation'
import styles from './Employers.module.css'

const benefits = [
  { title: 'Easy job posting', description: 'Publish your vacancies', icon: PiGlobeHemisphereWest },
  { title: 'Discover talent', description: 'Across roles and industries', icon: PiTarget },
  { title: 'Manage candidates', description: 'From application to shortlist', icon: PiCheckBold },
]

export const employerFaqs = [
  {
    question: 'Can my company create an account today?',
    answer: 'When pilot registration is open, select Request company access. Create an account or sign in with your existing candidate account, verify your email, then submit your company details for MCC review. You will need your CAC number and authorization to represent the company.',
  },
  {
    question: 'How do I post my first job?',
    answer: 'Company job posting is not available in the pilot workspace yet. Contact MCC to discuss current recruitment support. Requesting company access does not publish a vacancy.',
  },
  {
    question: 'What will the employer workspace include?',
    answer: 'Approved pilot companies can sign in to a read-only company overview and see their access status. The previews illustrate future tools for vacancies, applications and shortlisting; those tools and employee invitations are not available yet.',
  },
  {
    question: 'Will other employers be able to see my applicants?',
    answer: 'The planned company workspaces will keep applications and review notes separate. Employers will only have access to applicants for their own vacancies, not every candidate registered on Jobs Lounge.',
  },
  {
    question: 'How much does it cost?',
    answer: 'Approved company pilot access is free, has no automatic expiry and requires no payment details. MCC can suspend access manually. Paid plans and subscriptions are not part of this pilot.',
  },
  {
    question: 'Can you help with the recruitment itself?',
    answer: 'Yes. Contact Mark Calthers Consulting to discuss recruitment support for your business. Our team can explain the services available for the roles you want to fill.',
  },
]

function HeroPreview() {
  return (
    <figure className={styles.heroArtwork}>
      <div aria-hidden="true" className={styles.orbit} />
      <div className={styles.people}>
        <Image
          src="/employers/hero-team.webp"
          alt=""
          fill
          preload
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 65vw, 760px"
          className={styles.peopleImage}
        />
      </div>

      <div aria-hidden="true" className={`${styles.floatingCard} ${styles.receipt}`}>
        <span className={styles.receiptCheck}><PiCheckBold /></span>
        <div><strong>Application received</strong><span>Ready for review</span></div>
      </div>

      <div aria-hidden="true" className={`${styles.floatingCard} ${styles.vacancyPreview}`}>
        <div className={styles.previewTop}><span className={styles.previewIcon}><PiArticle /></span><span>Sample vacancy</span></div>
        <strong>Marketing Manager</strong>
        <p>Lagos · Full time</p>
        <div className={styles.previewBottom}><span><i />Published</span><PiArrowUpRightBold /></div>
      </div>

      <div aria-hidden="true" className={`${styles.floatingCard} ${styles.shortlistPreview}`}>
        <div className={styles.previewTop}><strong>Candidate shortlist</strong><span className={styles.smallCheck}><PiCheckBold /></span></div>
        <div className={styles.previewPerson}><span className={styles.avatarPeach}>AO</span><div>Amara Okafor<small>Marketing</small></div><PiCheckBold /></div>
        <div className={styles.previewPerson}><span className={styles.avatarGreen}>KE</span><div>Kelechi Eze<small>Operations</small></div><PiCheckBold /></div>
      </div>
      <figcaption className={styles.previewCaption}>Illustrative hiring previews</figcaption>
    </figure>
  )
}

function PostingPreview() {
  return (
    <div aria-hidden="true" className={styles.postingPreview}>
      <div className={styles.previewTop}><strong>Create job</strong><span className={styles.draft}>Draft</span></div>
      <span className={styles.fieldLabel}>Job title</span>
      <div className={styles.previewField}>Product Designer</div>
      <span className={styles.fieldLabel}>Location</span>
      <div className={styles.previewField}>Abuja, Nigeria</div>
      <div className={styles.fieldColumns}>
        <div><span className={styles.fieldLabel}>Job type</span><div className={styles.previewField}>Full time</div></div>
        <div><span className={styles.fieldLabel}>Work arrangement</span><div className={styles.previewField}>Hybrid</div></div>
      </div>
      <div className={styles.previewPostButton}>Publish vacancy <PiArrowUpRightBold /></div>
    </div>
  )
}

function DiscoveryPreview() {
  return (
    <div aria-hidden="true" className={styles.discoveryPreview}>
      <div className={styles.searchPreview}><PiMagnifyingGlass />Find applicants</div>
      <div className={styles.applicantPreview}><span className={styles.avatarBlue}>AB</span><div>Ayodele Bello<small>Product Designer</small></div><PiArrowUpRightBold /></div>
      <div className={styles.applicantPreview}><span className={styles.avatarBlue}>NO</span><div>Nneka Obi<small>UX Designer</small></div><PiArrowUpRightBold /></div>
    </div>
  )
}

function ShortlistBoardPreview() {
  return (
    <div aria-hidden="true" className={styles.boardPreview}>
      <div className={styles.boardColumn}>
        <span className={styles.boardTitle}><i />To review <span>3</span></span>
        <div><span className={styles.miniAvatar}>TB</span><span>Tomi Bello<small>Brand strategy</small></span></div>
        <div><span className={`${styles.miniAvatar} ${styles.avatarPeach}`}>AO</span><span>Amara O.<small>Marketing</small></span></div>
        <div><span className={styles.miniAvatar}>FO</span><span>Femi Ojo<small>Product design</small></span></div>
      </div>
      <div className={styles.boardColumn}>
        <span className={styles.boardTitle}><i />Shortlisted <span>2</span></span>
        <div><span className={`${styles.miniAvatar} ${styles.avatarGreen}`}>KE</span><span>Kelechi E.<small>Operations</small></span></div>
        <div><span className={styles.miniAvatar}>NO</span><span>Nneka O.<small>UX design</small></span></div>
      </div>
    </div>
  )
}

export default function EmployerLandingPage() {
  return (
    <div className={styles.page}>
      <div className={styles.frame}>
        <EmployerNavigation />
        <main id="main-content" tabIndex={-1}>
          <div className={styles.shell}>
            <section className={styles.hero} aria-labelledby="employer-hero-heading">
              <div className={styles.heroCopy}>
                <p className={styles.heroEyebrow}><span />Jobs Lounge for employers</p>
                <h1 id="employer-hero-heading"><span>Great hires.</span><span>Stronger{' '}<span className={styles.heroLastWord}>teams.</span></span></h1>
                <p className={styles.heroDescription}>A connected hiring workspace is taking shape. Request free pilot access for your company while we prepare the recruitment tools.</p>
                <div className={styles.heroActions}>
                  <Link href="/company/register" className={`${styles.button} ${styles.lightButton}`}>
                    Request company access <span className={styles.buttonIcon}><PiArrowUpRightBold aria-hidden="true" /></span>
                  </Link>
                  <a href="#how-it-works" className={styles.howLink}>See how it works <PiArrowDownBold aria-hidden="true" /></a>
                </div>
              </div>
              <HeroPreview />
            </section>

            <div className={styles.benefitStrip} aria-label="Hiring workspace highlights">
              {benefits.map(({ title, description, icon: Icon }) => (
                <div className={styles.benefit} key={title}>
                  <span className={styles.benefitIcon}><Icon aria-hidden="true" /></span>
                  <div><strong>{title}</strong><p>{description}</p></div>
                </div>
              ))}
            </div>
          </div>

          <section id="how-it-works" className={`${styles.contentShell} ${styles.experience}`} aria-labelledby="employer-experience-heading">
            <div className={styles.sectionIntroduction}>
              <p className={styles.eyebrow}>The hiring experience</p>
              <h2 id="employer-experience-heading">One platform. <span>Every stage of hiring.</span></h2>
              <p>Spend more time getting to know great candidates, with a simpler way to recruit.</p>
            </div>

            <div className={styles.experienceGrid}>
              <article className={`${styles.experienceCard} ${styles.postingCard}`}>
                <div className={styles.cardCopy}>
                  <p className={styles.step}>01 / Post</p>
                  <h3>Get your vacancy out there.</h3>
                  <p>Create a job listing and reach the people your business needs.</p>
                </div>
                <PostingPreview />
                <div aria-hidden="true" className={styles.postingRings} />
              </article>

              <article className={`${styles.experienceCard} ${styles.discoveryCard}`}>
                <div className={styles.cardCopy}>
                  <p className={styles.step}>02 / Discover</p>
                  <h3>Find people<br />who fit.</h3>
                  <p>Connect with relevant talent through applications to your vacancies.</p>
                </div>
                <DiscoveryPreview />
              </article>

              <article className={`${styles.experienceCard} ${styles.reviewCard}`}>
                <div className={styles.cardCopy}>
                  <p className={styles.step}>03 / Shortlist</p>
                  <h3>Move hiring<br />forward.</h3>
                  <p>Review applications, organise your shortlist and keep the next step clear.</p>
                </div>
                <ShortlistBoardPreview />
                <div aria-hidden="true" className={styles.reviewRings} />
              </article>
            </div>
            <p className={styles.previewNote}>A preview of the employer experience. Sample names and vacancies are illustrative.</p>
          </section>

          <section className={`${styles.contentShell} ${styles.employerDetails}`} aria-labelledby="employer-details-heading">
            <div className={styles.detailsIntroduction}>
              <p className={styles.eyebrow}>Built around your next hire</p>
              <h2 id="employer-details-heading">A clearer view.<br /><span>A stronger hiring process.</span></h2>
              <p>Built on the recruitment tools used by Mark Calthers Consulting. Designed to keep the work in one place, and the people at the centre.</p>
            </div>
            <div className={styles.detailsList}>
              <div><span className={styles.detailIcon}><PiBriefcase aria-hidden="true" /></span><div><h3>Give every role a proper home</h3><p>Bring the job description, requirements and applications together.</p></div></div>
              <div><span className={styles.detailIcon}><PiUsers aria-hidden="true" /></span><div><h3>Keep your team on the same page</h3><p>See who needs a review, who is shortlisted and where things stand.</p></div></div>
              <div><span className={styles.detailIcon}><PiShieldCheck aria-hidden="true" /></span><div><h3>A workspace of your own</h3><p>Independent company workspaces are being prepared, with access limited to your own recruitment.</p></div></div>
            </div>
          </section>

          <section id="employer-access" className={`${styles.contentShell} ${styles.accessSection}`} aria-labelledby="employer-access-heading">
            <div className={styles.accessCard}>
              <div>
                <p className={styles.eyebrow}>Employer access &amp; pricing</p>
                <h2 id="employer-access-heading">Let&apos;s find the right<br />setup for your hiring.</h2>
                <p>Request free pilot access, subject to MCC review. Approved companies receive a read-only overview while recruitment tools are being prepared.</p>
                <Link href="/company/register" className={styles.button}>Request company access <span className={styles.buttonIcon}><PiArrowUpRightBold aria-hidden="true" /></span></Link>
              </div>
              <div className={styles.accessAside}>
                <span className={styles.accessBadge}>Free pilot access</span>
                <h3>Start with what<br />your business needs.</h3>
                <p>No payment details or automatic expiry. Already registered? Use Company sign in. MCC staff continue through the separate MCC team sign in.</p>
                <Link href="/vacancies">Looking for a job instead? <PiArrowRight aria-hidden="true" /></Link>
              </div>
            </div>
          </section>

          <section id="recruitment-services" className={`${styles.contentShell} ${styles.services}`} aria-labelledby="employer-services-heading">
            <div>
              <p className={styles.eyebrow}>Mark Calthers Consulting</p>
              <h2 id="employer-services-heading">Need more than a job post?</h2>
              <p>Talk to our recruitment team about finding and assessing candidates for your business.</p>
            </div>
            <Link href="/contact" className={styles.serviceLink}>Discuss recruitment support <PiArrowUpRightBold aria-hidden="true" /></Link>
          </section>

          <section className={`${styles.contentShell} ${styles.faqSection}`} aria-labelledby="employer-faq-heading">
            <div className={styles.faqIntroduction}>
              <p className={styles.eyebrow}>A few things to know</p>
              <h2 id="employer-faq-heading">Good questions.<br /><span>Clear answers.</span></h2>
              <p>Still have something on your mind? <Link href="/contact">Talk to us.</Link></p>
            </div>
            <div className={styles.faqList}>
              {employerFaqs.map(({ question, answer }) => (
                <details className={styles.faq} key={question}>
                  <summary>{question}<PiPlus aria-hidden="true" /></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>

          <EmployerClosingStatement />
        </main>
        <Footer />
      </div>
    </div>
  )
}
