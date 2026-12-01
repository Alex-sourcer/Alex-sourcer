import { describe, expect, it } from 'vitest';
import { DEFAULT_ROLE, SAMPLE_JOB_DESCRIPTION } from '../data/role';
import { simulateExtraction } from './jdParser';

describe('simulated JD extraction', () => {
  it('extracts structured criteria from the sample JD', () => {
    const { patch } = simulateExtraction(SAMPLE_JOB_DESCRIPTION, DEFAULT_ROLE);
    expect(patch.title).toContain('Senior Backend Engineer');
    expect(patch.location).toContain('Madrid');
    expect(patch.seniority).toContain('Senior');
    expect(patch.technicalRequirements).toEqual(expect.arrayContaining(['Go', 'Kotlin', 'Kafka', 'PostgreSQL', 'AWS']));
    expect(patch.mandatory).toHaveLength(3);
    expect(patch.mandatory!.map((m) => m.id)).toEqual(['m_backend', 'm_distributed', 'm_financial']);
    expect(patch.mandatory!.map((m) => m.label)).toEqual(['Production backend ownership', 'Distributed systems in production', 'High-integrity financial data']);
    expect(patch.niceToHave!.length).toBeGreaterThanOrEqual(5);
    expect(patch.calibrationQuestions!.length).toBeGreaterThanOrEqual(4);
  });

  it('builds readable labels for a new JD', () => {
    const jd = 'Data Engineer\nLocation: Lisbon\n\nMust have\n- Experience with Spark: batch and streaming jobs.\n- Hands-on experience with dbt (Core or Cloud).\n';
    const { patch } = simulateExtraction(jd, { ...DEFAULT_ROLE, mandatory: [] });
    expect(patch.mandatory!.map((m) => m.label)).toEqual(['Spark', 'Dbt']);
    expect(patch.location).toBe('Lisbon');
  });
});
