import { useEffect, useState, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import MedicineList from '@/components/ui/MedicineList';
import EditMedicineModal from '@/components/ui/EditMedicineModal';
import MedicineDetailsModal from '@/components/ui/MedicineDetailsModal';
import { ComparedMedicine, ComparisonStatus } from '@/lib/types';
import { comparePrescriptions } from '@/lib/compare';
import {
  clearPrescriptions,
  loadNewPrescriptions,
  loadOldPrescriptions,
  savePrescriptions,
} from '@/lib/storage';
import styles from './Compare.module.css';

type FilterOption = 'All' | ComparisonStatus;

function CompareContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'single';

  const [medicines, setMedicines] = useState<ComparedMedicine[]>([]);
  const [selectedMedicine, setSelectedMedicine] = useState<ComparedMedicine | null>(null);
  const [editingMedicine, setEditingMedicine] = useState<ComparedMedicine | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');

  const persistActiveMedicines = (updatedList: ComparedMedicine[]) => {
    const activeOnly = updatedList.filter(m => m.status !== 'Removed');
    savePrescriptions(activeOnly);
  };

  const handleEditSave = (updated: ComparedMedicine) => {
    const updatedMedicines = medicines.map(m => m.id === updated.id ? updated : m);
    setMedicines(updatedMedicines);
    persistActiveMedicines(updatedMedicines);
    setEditingMedicine(null);
  };

  const handleAddSave = (newMed: ComparedMedicine) => {
    const entry: ComparedMedicine = {
      ...newMed,
      id: `manual-${Date.now()}`,
      status: mode === 'compare' ? 'Added' : 'Unchanged',
    };
    const updatedMedicines = [...medicines, entry];
    setMedicines(updatedMedicines);
    persistActiveMedicines(updatedMedicines);
    setIsAdding(false);
  };

  const handleDelete = (medicine: ComparedMedicine) => {
    const updatedMedicines = medicines.filter(m => m.id !== medicine.id);
    setMedicines(updatedMedicines);
    persistActiveMedicines(updatedMedicines);
  };

  const handleReset = () => {
    clearPrescriptions();
    navigate('/upload');
  };

  useEffect(() => {
    const newRaw = loadNewPrescriptions();
    const oldRaw = loadOldPrescriptions();

    let finalMedicines: ComparedMedicine[] = [];

    if (newRaw.length > 0) {
      const newMeds = newRaw.map((m, i) => ({
        ...m,
        id: m.id || `new-${i}`,
      }));

      if (mode === 'compare' && oldRaw.length > 0) {
        const oldMeds = oldRaw.map((m, i) => ({
          ...m,
          id: m.id || `old-${i}`,
        }));
        finalMedicines = comparePrescriptions(oldMeds, newMeds);
      } else {
        finalMedicines = newMeds.map(m => ({
          ...m,
          status: 'Unchanged' as ComparisonStatus
        }));
      }
    }

    setMedicines(finalMedicines);
  }, [mode]);

  // Filter medicines by status
  const added = medicines.filter(m => m.status === 'Added');
  const removed = medicines.filter(m => m.status === 'Removed');
  const modified = medicines.filter(m => m.status === 'Modified');
  const unchanged = medicines.filter(m => m.status === 'Unchanged');

  if (medicines.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No comparison data found</h2>
          <p className={styles.emptyText}>Please upload your prescriptions first to see the comparison.</p>
          <Button onClick={() => navigate('/upload')}>Go to Upload</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h1 className={styles.title}>
            {mode === 'compare' ? 'Prescription Analysis' : 'Your Prescriptions'}
          </h1>
          <p className={styles.subtitle}>
            {mode === 'compare'
              ? 'Here is what changed between your prescriptions.'
              : 'Here are the medicines found in your prescription.'}
          </p>
        </motion.div>

        <motion.div
          className={styles.actions}
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
        >
          <Button variant="outline" onClick={() => setIsAdding(true)}>
            <FiPlus style={{ marginRight: '6px' }} /> Add Medicine
          </Button>
          <Button variant="outline" onClick={() => navigate('/upload')}>Edit Uploads</Button>
          <Button onClick={() => navigate(`/schedule?mode=${mode}`)}>Generate Schedule</Button>
          <Button variant="outline" onClick={handleReset}>Reset</Button>
        </motion.div>
      </div>

      {mode === 'compare' && (
        <>
          <motion.div
            className={styles.summaryCards}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className={styles.summaryCard}>
              <div className={styles.summaryValue} style={{ color: 'var(--status-added)' }}>{added.length}</div>
              <div className={styles.summaryLabel}>Newly Added</div>
            </Card>
            <Card className={styles.summaryCard}>
              <div className={styles.summaryValue} style={{ color: 'var(--status-removed)' }}>{removed.length}</div>
              <div className={styles.summaryLabel}>Removed</div>
            </Card>
            <Card className={styles.summaryCard}>
              <div className={styles.summaryValue} style={{ color: 'var(--status-modified)' }}>{modified.length}</div>
              <div className={styles.summaryLabel}>Modified</div>
            </Card>
            <Card className={styles.summaryCard}>
              <div className={styles.summaryValue} style={{ color: 'var(--status-unchanged)' }}>{unchanged.length}</div>
              <div className={styles.summaryLabel}>Unchanged</div>
            </Card>
          </motion.div>

          <div className={styles.filterBar}>
            {(['All', 'Added', 'Modified', 'Removed', 'Unchanged'] as FilterOption[]).map((filter) => (
              <button
                key={filter}
                type="button"
                className={`${styles.filterChip} ${activeFilter === filter ? styles.filterChipActive : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>
        </>
      )}

      <motion.div
        className={styles.listsContainer}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        {mode === 'compare' ? (
          <>
            {(activeFilter === 'All' || activeFilter === 'Added') && (
              <MedicineList title="Added Medicines" medicines={added} onMedicineClick={setSelectedMedicine} onEdit={setEditingMedicine} onDelete={handleDelete} />
            )}
            {(activeFilter === 'All' || activeFilter === 'Modified') && (
              <MedicineList title="Modified Medicines" medicines={modified} onMedicineClick={setSelectedMedicine} onEdit={setEditingMedicine} onDelete={handleDelete} />
            )}
            {(activeFilter === 'All' || activeFilter === 'Removed') && (
              <MedicineList title="Removed Medicines" medicines={removed} onMedicineClick={setSelectedMedicine} onDelete={handleDelete} />
            )}
            {(activeFilter === 'All' || activeFilter === 'Unchanged') && (
              <MedicineList title="Unchanged Medicines" medicines={unchanged} onMedicineClick={setSelectedMedicine} onEdit={setEditingMedicine} onDelete={handleDelete} />
            )}
          </>
        ) : (
          <MedicineList
            title="Your Medicines"
            medicines={medicines}
            onMedicineClick={setSelectedMedicine}
            onEdit={setEditingMedicine}
            onDelete={handleDelete}
          />
        )}
      </motion.div>

      {/* AI Details Modal */}
      {selectedMedicine && (
        <MedicineDetailsModal
          medicine={selectedMedicine}
          onClose={() => setSelectedMedicine(null)}
        />
      )}

      {/* Edit Modal */}
      {editingMedicine && (
        <EditMedicineModal
          medicine={editingMedicine}
          mode="edit"
          onClose={() => setEditingMedicine(null)}
          onSave={handleEditSave}
        />
      )}

      {/* Add Modal */}
      {isAdding && (
        <EditMedicineModal
          medicine={{
            id: '',
            name: '',
            dosage: '',
            timing: 'Morning',
            foodInstruction: 'After Food',
            uses: '',
            status: mode === 'compare' ? 'Added' : 'Unchanged',
          }}
          mode="add"
          onClose={() => setIsAdding(false)}
          onSave={handleAddSave}
        />
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={
      <div className={styles.page} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)' }}>Loading analysis...</p>
      </div>
    }>
      <CompareContent />
    </Suspense>
  );
}
