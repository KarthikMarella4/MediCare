import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiZap,
  FiShield,
  FiCalendar,
  FiUpload,
  FiFileText,
  FiDownload,
  FiArrowRight,
  FiCheckCircle,
} from 'react-icons/fi';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import MedicineTypeIcon from '@/components/ui/MedicineTypeIcon';
import styles from './Home.module.css';

const PREVIEW_MEDS = [
  { name: 'Metformin', dosage: '500mg', meta: 'Morning • After Food', status: 'Unchanged' as const },
  { name: 'Oint. Mupirocin', dosage: 'Apply', meta: 'Night • External', status: 'Added' as const },
  { name: 'Azithromycin', dosage: '250mg', meta: 'Morning • Before Food', status: 'Modified' as const },
];

export default function Home() {
  return (
    <div className={styles.page}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroContent}>
            <motion.div
              className={styles.brandBadge}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <img src="/logo.png" alt="" className={styles.badgeLogo} />
              <span>AI-Powered Prescription Assistant</span>
            </motion.div>

            <motion.h1
              className={styles.title}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
            >
              Your Personal{' '}
              <span className={styles.brandGradient}>Medical Dashboard</span>
            </motion.h1>

            <motion.p
              className={styles.subtitle}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
            >
              Upload a photo or PDF of your prescription to extract every medicine, compare old vs. new changes, and export a clean daily timetable.
            </motion.p>

            <motion.div
              className={styles.actions}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18 }}
            >
              <Link to="/upload" className={styles.ctaLink}>
                <Button size="lg" className={styles.primaryCta}>
                  Start Analyzing <FiArrowRight style={{ marginLeft: '8px' }} />
                </Button>
              </Link>
              <Link to="/schedule" className={styles.ctaLink}>
                <Button variant="outline" size="lg" className={styles.secondaryCta}>
                  View Schedule
                </Button>
              </Link>
            </motion.div>

            <motion.div
              className={styles.highlights}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.28 }}
            >
              <span><FiCheckCircle className={styles.highlightIcon} /> Photo &amp; PDF Support</span>
              <span><FiCheckCircle className={styles.highlightIcon} /> Change Detection</span>
              <span><FiCheckCircle className={styles.highlightIcon} /> One-Tap PDF Export</span>
            </motion.div>
          </div>

          {/* Visual Preview Card */}
          <motion.div
            className={styles.previewWrapper}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className={styles.previewCard}>
              <div className={styles.previewHeader}>
                <div className={styles.previewBrand}>
                  <img src="/logo.png" alt="MediCare" className={styles.previewLogo} />
                  <div>
                    <div className={styles.previewTitle}>
                      <span style={{ color: '#1e3884' }}>Medi</span>
                      <span style={{ color: '#00a292' }}>Care</span> Summary
                    </div>
                    <div className={styles.previewSub}>Sample Prescription Analysis</div>
                  </div>
                </div>
                <span className={styles.previewCount}>3 Active</span>
              </div>

              <div className={styles.previewList}>
                {PREVIEW_MEDS.map((med) => (
                  <div key={med.name} className={styles.previewItem}>
                    <div className={styles.previewItemLeft}>
                      <span className={styles.previewIconBox}>
                        <MedicineTypeIcon medicine={med} size={18} />
                      </span>
                      <div>
                        <div className={styles.previewMedName}>{med.name}</div>
                        <div className={styles.previewMedMeta}>{med.meta}</div>
                      </div>
                    </div>
                    <span
                      className={`${styles.previewStatus} ${
                        med.status === 'Added'
                          ? styles.statusAdded
                          : med.status === 'Modified'
                          ? styles.statusModified
                          : styles.statusUnchanged
                      }`}
                    >
                      {med.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className={styles.stepsBand}>
        <div className={styles.stepsSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>How It Works</h2>
            <p className={styles.sectionSubtitle}>From paper prescription to daily timetable in three quick steps.</p>
          </div>
          <div className={styles.stepsGrid}>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>1</div>
              <FiUpload className={styles.stepIcon} />
              <h3 className={styles.stepTitle}>Upload Prescription</h3>
              <p className={styles.stepText}>Snap a photo or upload a PDF of your latest prescription (and optionally an older one).</p>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>2</div>
              <FiFileText className={styles.stepIcon} />
              <h3 className={styles.stepTitle}>Review &amp; Compare</h3>
              <p className={styles.stepText}>AI lists every medicine with dosage, timing, uses, side effects, and highlights changes.</p>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>3</div>
              <FiDownload className={styles.stepIcon} />
              <h3 className={styles.stepTitle}>Export Schedule</h3>
              <p className={styles.stepText}>Get a neat Morning, Afternoon &amp; Night timetable and download it as a PDF.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.featuresBand}>
        <div className={styles.features}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Built for Everyday Care</h2>
            <p className={styles.sectionSubtitle}>Everything you need to understand and organize your prescriptions.</p>
          </div>

          <div className={styles.featuresGrid}>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <Card className={styles.featureCard}>
                <div className={`${styles.featureIcon} ${styles.iconTeal}`}>
                  <FiZap />
                </div>
                <h3 className={styles.featureTitle}>Instant AI Extraction</h3>
                <p className={styles.featureText}>
                  Reads handwritten or printed prescriptions in seconds — extracting medicine names, dosages, timings, and food instructions automatically.
                </p>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.08 }}>
              <Card className={styles.featureCard}>
                <div className={`${styles.featureIcon} ${styles.iconNavy}`}>
                  <FiShield />
                </div>
                <h3 className={styles.featureTitle}>Smart Change Detection</h3>
                <p className={styles.featureText}>
                  Compare new and old prescriptions side-by-side. Every added, modified, or discontinued medicine is clearly flagged so nothing slips through.
                </p>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.16 }}>
              <Card className={styles.featureCard}>
                <div className={`${styles.featureIcon} ${styles.iconAmber}`}>
                  <FiCalendar />
                </div>
                <h3 className={styles.featureTitle}>Clean Schedule &amp; PDF</h3>
                <p className={styles.featureText}>
                  Generates a structured daily timetable with clear medicine icons. Save or share it as a crisp PDF with family or your doctor.
                </p>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
