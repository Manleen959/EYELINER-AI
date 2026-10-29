import os
import io
import pandas as pd
import numpy as np

def main():
    print("Loading FairFace validation parquet...")
    url = "https://huggingface.co/datasets/HuggingFaceM4/FairFace/resolve/main/0.25/validation-00000-of-00001-951dbd63c8724ee1.parquet"
    df = pd.read_parquet(url)
    print(f"Loaded {len(df)} validation samples.")

    race_map = {
        0: 'East Asian',
        1: 'Indian',
        2: 'Black',
        3: 'White',
        4: 'Middle Eastern',
        5: 'Latino_Hispanic',
        6: 'Southeast Asian'
    }
    gender_map = {
        0: 'Male',
        1: 'Female'
    }

    df['race_label'] = df['race'].map(race_map)
    df['gender_label'] = df['gender'].map(gender_map)

    # Filter out infant/toddler (age 0: 0-2) for reliable facial feature landmarking
    adult_df = df[df['age'] >= 2].copy()

    # Stratified sample 100 images balanced across race and gender with seed 42
    # 7 races * 2 genders = 14 strata. Sample 7 from 12 strata and 8 from 2 strata = 100
    np.random.seed(42)
    strata = adult_df.groupby(['race_label', 'gender_label'])
    
    sampled_indices = []
    # Target counts per group
    counts = [7] * 14
    counts[0] += 1
    counts[1] += 1
    
    group_idx = 0
    for (race, gender), group in strata:
        n_to_sample = counts[group_idx]
        sample = group.sample(n=min(n_to_sample, len(group)), random_state=42)
        sampled_indices.extend(sample.index.tolist())
        group_idx += 1

    sampled_df = adult_df.loc[sampled_indices].copy()
    sampled_df = sampled_df.sample(frac=1, random_state=42).reset_index(drop=True)
    sampled_df = sampled_df.iloc[:100]

    print(f"Selected {len(sampled_df)} balanced samples.")
    print("Race distribution:\n", sampled_df['race_label'].value_counts())
    print("Gender distribution:\n", sampled_df['gender_label'].value_counts())

    output_dir = os.path.join("dataset", "fairface")
    os.makedirs(output_dir, exist_ok=True)

    csv_rows = []
    for idx, row in sampled_df.iterrows():
        img_filename = f"fairface_val_{idx+1:03d}.jpg"
        img_path = os.path.join(output_dir, img_filename)

        # Extract image bytes
        img_bytes = row['image']['bytes']
        with open(img_path, 'wb') as f:
            f.write(img_bytes)

        csv_rows.append({
            'filename': f"fairface/{img_filename}",
            'person_id': f"ff_val_{idx+1:03d}",
            'mst_level': "",
            'undertone': "",
            'eye_shape': "",
            'group': row['race_label']
        })

    labels_df = pd.DataFrame(csv_rows, columns=['filename', 'person_id', 'mst_level', 'undertone', 'eye_shape', 'group'])
    labels_csv_path = os.path.join("dataset", "labels.csv")
    labels_df.to_csv(labels_csv_path, index=False)
    print(f"Wrote 100 images to {output_dir}")
    print(f"Wrote labels template to {labels_csv_path}")

if __name__ == "__main__":
    main()
