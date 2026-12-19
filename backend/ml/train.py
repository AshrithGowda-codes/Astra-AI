import os
import torch
import torch.nn as nn
import torch.optim as optim
from torchvision import transforms, models
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from PIL import Image
import numpy as np
import random

# Configuration
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "datasets", "crop_diseases", "prepared", "unified")
MODEL_SAVE_PATH = os.path.join(os.path.dirname(__file__), "unified_v2_crop_disease_model.pth")
BATCH_SIZE = 16 # Configurable. Reduce to 8 if CUDA out-of-memory occurs on 4GB VRAM.
EPOCHS = 15

def set_seed(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)

class SafeImageFolder(Dataset):
    """
    Custom Dataset to gracefully handle empty class directories without raising FileNotFoundError.
    Also allows forcing a specific class_to_idx mapping to ensure val matches train perfectly.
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

def get_transforms():
    train_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomVerticalFlip(), # Appropriate for top-down or rotation-invariant leaf/crop imagery
        transforms.RandomRotation(10),
        transforms.RandomAffine(degrees=0, translate=(0.1, 0.1)),
        transforms.ColorJitter(brightness=0.2, contrast=0.2),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    val_transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    return train_transform, val_transform

def train_model():
    set_seed(42)
    
    if not os.path.exists(DATA_DIR):
        print(f"Error: Dataset directory {DATA_DIR} not found.")
        return

    train_dir = os.path.join(DATA_DIR, 'train')
    val_dir = os.path.join(DATA_DIR, 'val')
    
    if not os.path.exists(train_dir) or not os.path.exists(val_dir):
        print("Error: 'train' or 'val' subdirectories not found in dataset.")
        return

    train_transform, val_transform = get_transforms()
    
    train_dataset = SafeImageFolder(train_dir, transform=train_transform)
    # Pass train classes to val to guarantee exact same mapping and 19 output nodes
    val_dataset = SafeImageFolder(val_dir, transform=val_transform, classes=train_dataset.classes, class_to_idx=train_dataset.class_to_idx)
    
    classes = train_dataset.classes
    print(f"Found {len(classes)} classes in train.")
    
    # Address Class Imbalance with WeightedRandomSampler
    class_counts = [0] * len(classes)
    for target in train_dataset.targets:
        class_counts[target] += 1
        
    print("\n--- Training Class Counts ---")
    for i, count in enumerate(class_counts):
        print(f"{classes[i]}: {count}")
        
    # Calculate sampling weights (inverse frequency)
    # Capping minimum count to 1 to avoid division by zero, though none should be 0 in train.
    # To prevent extreme oversampling of tiny classes, we can dampen the weight slightly or just use pure inverse.
    # Using pure inverse frequency: weight = 1.0 / count
    class_weights = [1.0 / max(count, 1) for count in class_counts]
    sample_weights = [class_weights[target] for target in train_dataset.targets]
    
    # Create the sampler
    sampler = WeightedRandomSampler(
        weights=sample_weights,
        num_samples=len(sample_weights), # Keep epoch size equal to total dataset size
        replacement=True
    )
    
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, sampler=sampler) # Shuffle must be False when using sampler
    val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False)
    
    # Report zero-sample validation classes
    val_class_counts = {cls: 0 for cls in classes}
    for target in val_dataset.targets:
        val_class_counts[classes[target]] += 1
        
    print("\n--- Validation Set Profile ---")
    for cls, count in val_class_counts.items():
        if count == 0:
            print(f"WARNING: Class '{cls}' has 0 validation samples.")
    print("------------------------------\n")
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")
    
    # Use MobileNetV2
    model = models.mobilenet_v2(weights=models.MobileNet_V2_Weights.DEFAULT)
    
    # Freeze features layers 0 to 13, unfreeze layers 14 to 18
    # model.features is a Sequential block.
    for i, child in enumerate(model.features.children()):
        if i < 14:
            for param in child.parameters():
                param.requires_grad = False
        else:
            for param in child.parameters():
                param.requires_grad = True
                
    # Replace and unfreeze classifier
    model.classifier[1] = nn.Linear(model.last_channel, len(classes))
    for param in model.classifier.parameters():
        param.requires_grad = True
        
    model = model.to(device)
    
    criterion = nn.CrossEntropyLoss() # Class weights removed because we use WeightedRandomSampler
    
    # Separate learning rates for fine-tuned features and classifier
    optimizer = optim.Adam([
        {'params': [p for p in model.features[14:].parameters() if p.requires_grad], 'lr': 1e-4},
        {'params': model.classifier.parameters(), 'lr': 1e-3}
    ])
    
    best_acc = 0.0
    
    for epoch in range(EPOCHS):
        print(f"Epoch {epoch+1}/{EPOCHS}")
        print("-" * 10)
        
        # Training phase
        model.train()
        running_loss = 0.0
        running_corrects = 0
        
        for inputs, labels in train_loader:
            inputs = inputs.to(device)
            labels = labels.to(device)
            
            optimizer.zero_grad()
            
            outputs = model(inputs)
            _, preds = torch.max(outputs, 1)
            loss = criterion(outputs, labels)
            
            loss.backward()
            optimizer.step()
            
            running_loss += loss.item() * inputs.size(0)
            running_corrects += torch.sum(preds == labels.data)
            
        epoch_loss = running_loss / len(train_dataset)
        epoch_acc = running_corrects.double() / len(train_dataset)
        
        print(f"Train Loss: {epoch_loss:.4f} Acc: {epoch_acc:.4f}")
        
        # Validation phase
        model.eval()
        val_loss = 0.0
        val_corrects = 0
        
        with torch.no_grad():
            for inputs, labels in val_loader:
                inputs = inputs.to(device)
                labels = labels.to(device)
                
                outputs = model(inputs)
                _, preds = torch.max(outputs, 1)
                loss = criterion(outputs, labels)
                
                val_loss += loss.item() * inputs.size(0)
                val_corrects += torch.sum(preds == labels.data)
                
        # Handle zero division safely
        val_epoch_loss = val_loss / max(1, len(val_dataset))
        val_epoch_acc = val_corrects.double() / max(1, len(val_dataset))
        
        print(f"Val Loss: {val_epoch_loss:.4f} Acc: {val_epoch_acc:.4f}")
        
        # Checkpoint based on global validation accuracy
        if val_epoch_acc > best_acc:
            best_acc = val_epoch_acc
            save_dict = {
                'state_dict': model.state_dict(),
                'classes': classes
            }
            torch.save(save_dict, MODEL_SAVE_PATH)
            print(f"Saved new best model to {MODEL_SAVE_PATH}")
            
    print(f"Training complete. Best Val Acc: {best_acc:.4f}")

if __name__ == "__main__":
    train_model()
