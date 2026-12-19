import os
import torch
from torchvision import transforms, models
from torch.utils.data import DataLoader, Dataset
from PIL import Image
from sklearn.metrics import classification_report, confusion_matrix
import numpy as np

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "datasets", "crop_diseases", "prepared", "unified")
MODEL_PATH = os.path.join(os.path.dirname(__file__), "unified_crop_disease_model.pth")
BATCH_SIZE = 16

class SafeImageFolder(Dataset):
    """
    Custom Dataset to gracefully handle empty class directories without raising FileNotFoundError.
    """
    def __init__(self, root, transform=None, classes=None, class_to_idx=None):
        self.root = root
        self.transform = transform
        
        if classes is None or class_to_idx is None:
            self.classes, self.class_to_idx = self._find_classes(self.root)
        else:
            self.classes = classes
            self.class_to_idx = class_to_idx
            
        self.samples = self._make_dataset(self.root, self.class_to_idx)
        self.targets = [s[1] for s in self.samples]
        
    def _find_classes(self, dir):
        classes = [d.name for d in os.scandir(dir) if d.is_dir()]
        classes.sort()
        class_to_idx = {cls_name: i for i, cls_name in enumerate(classes)}
        return classes, class_to_idx
        
    def _make_dataset(self, dir, class_to_idx):
        images = []
        dir = os.path.expanduser(dir)
        for target_class in sorted(class_to_idx.keys()):
            class_index = class_to_idx[target_class]
            target_dir = os.path.join(dir, target_class)
            if not os.path.isdir(target_dir):
                continue
            for root, _, fnames in sorted(os.walk(target_dir, followlinks=True)):
                for fname in sorted(fnames):
                    if fname.lower().endswith(('.jpg', '.jpeg', '.png', '.ppm', '.bmp', '.pgm', '.tif', '.tiff', '.webp')):
                        path = os.path.join(root, fname)
                        images.append((path, class_index))
        return images
        
    def __len__(self):
        return len(self.samples)
        
    def __getitem__(self, index):
        path, target = self.samples[index]
        sample = Image.open(path).convert('RGB')
        if self.transform is not None:
            sample = self.transform(sample)
        return sample, target

def evaluate_model():
    if not os.path.exists(MODEL_PATH):
        print(f"Error: Model file {MODEL_PATH} not found. Please train the model first.")
        return
        
    test_dir = os.path.join(DATA_DIR, 'test')
    if not os.path.exists(test_dir):
        print(f"Error: Test dataset directory {test_dir} not found.")
        return

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Evaluating on device: {device}")
    
    # Load model configuration to get global 19-class mapping
    checkpoint = torch.load(MODEL_PATH, map_location=device)
    classes = checkpoint['classes']
    class_to_idx = {cls_name: i for i, cls_name in enumerate(classes)}
    
    val_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    # Pass global classes to test dataset to ensure it uses the exact 19-class output mapping
    test_dataset = SafeImageFolder(test_dir, transform=val_transform, classes=classes, class_to_idx=class_to_idx)
    test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)
    
    model = models.mobilenet_v2(weights=None)
    model.classifier[1] = torch.nn.Linear(model.last_channel, len(classes))
    model.load_state_dict(checkpoint['state_dict'])
    model = model.to(device)
    model.eval()
    
    all_preds = []
    all_labels = []
    
    print("\n------------------------------------------------------------")
    print("WARNING: The test set only contains 21 Arecanut samples.")
    print("It does NOT evaluate Paddy performance, and some Arecanut")
    print("classes have zero test samples.")
    print("------------------------------------------------------------\n")
    
    with torch.no_grad():
        for inputs, labels in test_loader:
            inputs = inputs.to(device)
            labels = labels.to(device)
            
            outputs = model(inputs)
            _, preds = torch.max(outputs, 1)
            
            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels.cpu().numpy())
            
    print("--- Evaluation Report ---")
    print(f"Evaluated Samples: {len(test_dataset)}")
    
    if len(test_dataset) == 0:
        print("No samples found to evaluate.")
        return
        
    acc = np.mean(np.array(all_preds) == np.array(all_labels))
    print(f"Overall Accuracy on evaluated subset: {acc:.4f}\n")
    
    # Count samples per class
    sample_counts = {i: 0 for i in range(len(classes))}
    for label in all_labels:
        sample_counts[label] += 1
        
    print("Classes with zero test samples:")
    zero_classes = []
    for i, cls_name in enumerate(classes):
        if sample_counts[i] == 0:
            zero_classes.append(cls_name)
    if zero_classes:
        for zc in zero_classes:
            print(f" - {zc}")
    else:
        print(" - None")
    print("\nClassification Report (including 0-support classes with warnings suppressed):")
    
    # zero_division=0 safely handles 0 support classes
    print(classification_report(all_labels, all_preds, labels=list(range(len(classes))), target_names=classes, zero_division=0))
    
    print("Confusion Matrix (19x19):")
    cm = confusion_matrix(all_labels, all_preds, labels=list(range(len(classes))))
    print(cm)

if __name__ == "__main__":
    evaluate_model()
