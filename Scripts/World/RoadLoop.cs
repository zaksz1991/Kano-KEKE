using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Infinite road: pools segments along +Z, recycles behind the player (keke).
/// Assign segment prefabs (road mesh + markings). Player must move mostly on Z.
/// </summary>
public class RoadLoop : MonoBehaviour
{
    public Transform player;
    public GameObject[] segmentPrefabs;
    public float segmentLength = 40f;
    public int segmentsAhead = 4;
    public int segmentsBehind = 2;

    readonly List<Transform> _segs = new List<Transform>();
    float _spawnedUntil;
    int _prefabIndex;

    void Start()
    {
        if (!player || segmentPrefabs == null || segmentPrefabs.Length == 0)
        {
            Debug.LogError("[RoadLoop] Assign player and at least one segment prefab.");
            enabled = false;
            return;
        }

        float z0 = player.position.z - segmentsBehind * segmentLength;
        _spawnedUntil = z0;
        int total = segmentsBehind + segmentsAhead + 1;
        for (int i = 0; i < total; i++)
            SpawnNext();
    }

    void Update()
    {
        if (!player) return;
        float pz = player.position.z;

        while (_spawnedUntil < pz + segmentsAhead * segmentLength)
            SpawnNext();

        for (int i = _segs.Count - 1; i >= 0; i--)
        {
            var s = _segs[i];
            if (!s) { _segs.RemoveAt(i); continue; }
            if (s.position.z + segmentLength < pz - segmentsBehind * segmentLength)
            {
                float newZ = _spawnedUntil;
                s.position = new Vector3(0f, 0f, newZ);
                _spawnedUntil += segmentLength;
                _segs.RemoveAt(i);
                _segs.Add(s);
            }
        }
    }

    void SpawnNext()
    {
        var prefab = segmentPrefabs[_prefabIndex % segmentPrefabs.Length];
        _prefabIndex++;
        var go = Instantiate(prefab, new Vector3(0f, 0f, _spawnedUntil), Quaternion.identity, transform);
        _segs.Add(go.transform);
        _spawnedUntil += segmentLength;
    }
}
