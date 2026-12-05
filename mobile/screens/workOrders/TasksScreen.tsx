import { Task } from '../../models/tasks';
import useFieldQueue from '../../hooks/useFieldQueue';
import { queueFieldChange, queueFieldPhoto } from '../../utils/offlineWorkOrders';
import { useTranslation } from 'react-i18next';
import { useContext, useEffect, useState } from 'react';
import { useSelector } from '../../store';
import { Text } from 'react-native-paper';
import { CustomSnackBarContext } from '../../contexts/CustomSnackBarContext';
import { ScrollView, StyleSheet } from 'react-native';
import SingleTask from '../../components/SingleTask';
import { RootStackScreenProps } from '../../types';
import * as ImagePicker from 'expo-image-picker';
import ImageView from 'react-native-image-viewing';
import { SheetManager } from 'react-native-actions-sheet';

export default function TasksScreen({
  navigation,
  route
}: RootStackScreenProps<'Tasks'>) {
  const { t }: { t: any } = useTranslation();
  const { tasksProps, workOrderId } = route.params;
  const [isImageViewerOpen, setIsImageViewerOpen] = useState<boolean>(false);
  const [currentImage, setCurrentImage] = useState<string>();
  const [currentImages, setCurrentImages] = useState<string[]>([]);
  const initialNotes = new Map();
  tasksProps.forEach((task) => {
    if (task.notes) {
      initialNotes.set(task.id, true);
    }
  });
  const [notes, setNotes] = useState<Map<number, boolean>>(initialNotes);
  const savedTasks = useSelector((state) => state.tasks.tasksByWorkOrder[workOrderId]) ?? tasksProps;
  const [tasks, setTasks] = useState<Task[]>(savedTasks);
  const entries = useFieldQueue(workOrderId);
  const { showSnackBar } = useContext(CustomSnackBarContext);

  useEffect(() => {
    setTasks(savedTasks.map((task) =>
      entries.reduce<Task>((current, entry) =>
        entry.kind === 'task' && entry.taskId === task.id
          ? { ...current, ...entry.after }
          : current, task)
    ));
  }, [savedTasks, entries]);

  function handleChange(value: string | number, id: number) {
    const task = tasks.find((current) => current.id === id);
    if (!task || task.value === value) return;
    queueFieldChange(workOrderId, {
      kind: 'task',
      taskId: id,
      before: { value: task.value ?? null },
      after: { value }
    })
      .then(() => showSnackBar(t('field_saved_locally'), 'success'))
      .catch(() => showSnackBar(t('task_update_failure'), 'error'));
  }

  function handleNoteChange(value: string, id: number) {
    const newTasks = tasks.map((task) => {
      if (task.id === id) {
        return { ...task, notes: value };
      }
      return task;
    });
    setTasks(newTasks);
  }

  function toggleNotes(id: number) {
    const newNotes = new Map(notes);
    newNotes.set(id, !newNotes.get(id));
    setNotes(newNotes);
  }

  function handleSaveNotes(value: string, id: number) {
    const task = savedTasks.find((current) => current.id === id);
    if (!task) return Promise.resolve();
    const before = entries.reduce<string>((notes, entry) =>
      entry.kind === 'task' && entry.taskId === id && 'notes' in entry.after
        ? entry.after.notes : notes, task.notes);
    return queueFieldChange(workOrderId, {
      kind: 'task',
      taskId: id,
      before: { notes: before ?? null },
      after: { notes: value }
    }).then(() => {
      showSnackBar(t('field_saved_locally'), 'success');
      toggleNotes(id);
    }).catch(() => showSnackBar(t('task_update_failure'), 'error'));
  }

  const handleZoomImage = (images: string[], image: string) => {
    setCurrentImage(image);
    setCurrentImages(images);
    setIsImageViewerOpen(true);
  };

  const uploadImage = async (taskId: number) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status === 'granted') {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.65
      });
      await onImagePicked(result, taskId);
    }
  };
  const takePhoto = async (taskId: number) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status === 'granted') {
      try {
        const result = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsMultipleSelection: true,
          selectionLimit: 10,
          quality: 0.65
        });
        await onImagePicked(result, taskId);
      } catch (e) {
        console.error(e);
      }
    }
  };
  const onImagePicked = async (
    result: ImagePicker.ImagePickerResult,
    taskId: number
  ) => {
    if (result.canceled) return;
    try {
      for (const asset of result.assets) {
        await queueFieldPhoto(workOrderId, taskId, asset.uri, asset.mimeType ?? 'image/jpeg');
      }
      showSnackBar(t('field_saved_locally'), 'success');
    } catch {
      showSnackBar(t('images_add_task_failure'), 'error');
    }
  };
  return (
    <ScrollView style={styles.container}>
      {entries.length > 0 && (
        <Text style={{ marginVertical: 8 }}>
          {t(entries.some((entry) => entry.blocked) ? 'field_sync_blocked' : 'field_sync_pending')}
        </Text>
      )}
      {tasks.map((task) => (
        <SingleTask
          key={task.id}
          task={task}
          handleChange={handleChange}
          handleNoteChange={handleNoteChange}
          handleSaveNotes={handleSaveNotes}
          toggleNotes={toggleNotes}
          handleSelectImages={(taskId) => {
            SheetManager.show('upload-file-sheet', {
              payload: {
                onPickImage: () => uploadImage(taskId),
                onTakePhoto: () => takePhoto(taskId)
              }
            });
          }}
          handleZoomImage={handleZoomImage}
          notes={notes}
        />
      ))}
      <ImageView
        images={currentImages.map((uri) => ({ uri }))}
        imageIndex={currentImages.findIndex((img) => img === currentImage)}
        visible={isImageViewerOpen}
        onRequestClose={() => setIsImageViewerOpen(false)}
      />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: 'white'
  }
});
