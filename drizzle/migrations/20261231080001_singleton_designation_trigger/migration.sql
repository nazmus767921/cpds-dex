DO $$
DECLARE
  dup_report text;
BEGIN
  SELECT string_agg(
    format('%s (%s): %s', d.name_bn, d.code, sub.holders),
    '; '
    ORDER BY d.report_priority, d.position_order
  )
  INTO dup_report
  FROM (
    SELECT
      p.designation_id,
      string_agg(p.full_name || ' [' || p.id::text || ']', ', ' ORDER BY p.created_at, p.id) AS holders
    FROM people p
    JOIN designations d ON d.id = p.designation_id
    WHERE p.status = 'active'
      AND d.category IN ('deputy_head', 'assistant_deputy_head')
    GROUP BY p.designation_id
    HAVING count(*) > 1
  ) sub
  JOIN designations d ON d.id = sub.designation_id;

  IF dup_report IS NOT NULL THEN
    RAISE EXCEPTION
      'Cannot enable singleton designation constraint due to existing duplicate active holders: %. Please resolve duplicates manually before re-running migrations.',
      dup_report;
  END IF;
END $$;--> statement-breakpoint

CREATE OR REPLACE FUNCTION enforce_singleton_designation()
RETURNS TRIGGER AS $$
DECLARE
  v_category text;
  v_name_bn text;
  v_holder_name text;
BEGIN
  IF NEW.status <> 'active' OR NEW.designation_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT category, name_bn
  INTO v_category, v_name_bn
  FROM designations
  WHERE id = NEW.designation_id
  FOR UPDATE;

  IF v_category IN ('deputy_head', 'assistant_deputy_head') THEN
    SELECT full_name
    INTO v_holder_name
    FROM people
    WHERE designation_id = NEW.designation_id
      AND status = 'active'
      AND id IS DISTINCT FROM NEW.id
    LIMIT 1;

    IF v_holder_name IS NOT NULL THEN
      RAISE EXCEPTION
        'এই পদবিটি (%) ইতিমধ্যে ''%''-কে নির্ধারিত আছে। একই পদে একাধিক ব্যক্তি নিযুক্ত হতে পারবেন না।',
        v_name_bn,
        v_holder_name
        USING ERRCODE = '23505';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

DROP TRIGGER IF EXISTS people_singleton_designation_trg ON people;--> statement-breakpoint

CREATE TRIGGER people_singleton_designation_trg
BEFORE INSERT OR UPDATE OF designation_id, status ON people
FOR EACH ROW
EXECUTE FUNCTION enforce_singleton_designation();
