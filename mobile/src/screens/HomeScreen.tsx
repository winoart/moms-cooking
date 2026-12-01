import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Recipe } from '../types/recipe';

interface HomeScreenProps {
  recipes: Recipe[];
  serverUrl: string;
  userId: string;
  onSaveServerUrl: (url: string) => void;
  onSelectRecipe: (recipe: Recipe) => void;
}

const DIFFICULTY_LABEL: Record<Recipe['difficulty'], string> = {
  easy: '초보 추천',
  medium: '보통',
  hard: '도전',
};

export function HomeScreen({
  recipes,
  serverUrl,
  userId,
  onSaveServerUrl,
  onSelectRecipe,
}: HomeScreenProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [draftUrl, setDraftUrl] = useState(serverUrl);
  const [tokenBalance, setTokenBalance] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const base = serverUrl.replace(/\/+$/, '');
    fetch(`${base}/api/tokens/${encodeURIComponent(userId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && typeof data?.balance === 'number') {
          setTokenBalance(data.balance);
        }
      })
      .catch(() => {
        if (active) setTokenBalance(null);
      });
    return () => {
      active = false;
    };
  }, [serverUrl, userId]);

  const handlePress = (recipe: Recipe) => {
    Haptics.selectionAsync().catch(() => {});
    onSelectRecipe(recipe);
  };

  const handleSave = () => {
    const trimmed = draftUrl.trim();
    if (trimmed) onSaveServerUrl(trimmed);
    setModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Text style={styles.badge}>엄마의 요리 · LiveKit WebRTC</Text>
          <TouchableOpacity
            style={[
              styles.tokenBtn,
              tokenBalance !== null ? styles.tokenBtnReady : styles.tokenBtnOffline,
            ]}
            onPress={() => {
              setDraftUrl(serverUrl);
              setModalVisible(true);
            }}
          >
            <Text style={styles.tokenBtnText}>
              {tokenBalance !== null ? `🫛 ${tokenBalance} 완두콩` : '⚙️ 서버 설정'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.header}>
          <Text style={styles.title}>오늘 뭐 해먹을까?</Text>
          <Text style={styles.subtitle}>
            요리만 고르고 폰을 내려놔.{'\n'}
            전화 통화처럼 말로만 조곤조곤 같이 만들어보자.
          </Text>
        </View>

        <View style={styles.list}>
          {recipes.map((recipe) => (
            <TouchableOpacity
              key={recipe.id}
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => handlePress(recipe)}
            >
              <View style={styles.cardTop}>
                <Text style={styles.emoji}>{recipe.emoji}</Text>
                <View style={styles.metaRow}>
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>{DIFFICULTY_LABEL[recipe.difficulty]}</Text>
                  </View>
                  <View style={styles.pillMuted}>
                    <Text style={styles.pillMutedText}>약 {recipe.totalMinutes}분</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.cardTitle}>{recipe.title}</Text>
              <Text style={styles.cardSubtitle}>{recipe.subtitle}</Text>

              <View style={styles.cardFooter}>
                <Text style={styles.stepCount}>
                  총 {recipe.steps.length}단계 · SOS 팁 {recipe.sosTips.length}개
                </Text>
                <Text style={styles.startText}>재료 확인하기 →</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>엄마 AI 서버 주소 설정</Text>
            <Text style={styles.modalDesc}>
              PC에서 실행 중인 토큰 서버 주소(예: http://172.30.1.14:8787)를 입력하면 LiveKit WebRTC 통화로 연결됩니다.
            </Text>
            <TextInput
              style={styles.input}
              value={draftUrl}
              onChangeText={setDraftUrl}
              placeholder="http://172.30.1.14:8787"
              placeholderTextColor="#A89888"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSave}>
                <Text style={styles.modalSaveText}>저장</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFBF5',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 36,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badge: {
    fontSize: 13,
    fontWeight: '700',
    color: '#D95D39',
  },
  tokenBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tokenBtnReady: {
    backgroundColor: '#E8F6EE',
  },
  tokenBtnOffline: {
    backgroundColor: '#FDECE6',
  },
  tokenBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2B2118',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#2B2118',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: '#6E5D4F',
  },
  list: {
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F0E4D7',
    shadowColor: '#3B2614',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  emoji: {
    fontSize: 38,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    backgroundColor: '#FDECE6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C84B28',
  },
  pillMuted: {
    backgroundColor: '#F5EFE8',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillMutedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6E5D4F',
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#2B2118',
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#6E5D4F',
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F5ECE2',
  },
  stepCount: {
    fontSize: 13,
    color: '#8C7A6B',
    fontWeight: '600',
  },
  startText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#D95D39',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(43, 33, 24, 0.48)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: '#FFFBF5',
    borderRadius: 22,
    padding: 22,
    gap: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2B2118',
  },
  modalDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6E5D4F',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5D5C5',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#2B2118',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#8C7A6B',
  },
  modalSave: {
    backgroundColor: '#D95D39',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  modalSaveText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
