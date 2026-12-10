using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Kano mix ~50% keke · 20% okada · 30% car. Dual road: same-dir +X, oncoming -X.
/// Pool and recycle by player Z. Assign prefabs from your imported GLBs.
/// </summary>
public class TrafficSpawner : MonoBehaviour
{
    public Transform player;
    public GameObject[] kekePrefabs;
    public GameObject[] okadaPrefabs;
    public GameObject[] carPrefabs;

    public int maxVehicles = 8;
    public float spawnAhead = 90f;
    public float despawnBehind = 40f;

    class Veh
    {
        public Transform t;
        public float speed;
        public float laneX;
        public bool opposite;
        public GameObject go;
    }

    readonly List<Veh> _list = new List<Veh>();

    void Start()
    {
        if (!player)
        {
            Debug.LogError("[Traffic] Assign player");
            enabled = false;
            return;
        }
        for (int i = 0; i < Mathf.Min(4, maxVehicles); i++)
            Spawn(true);
    }

    void Update()
    {
        if (!player) return;
        float pz = player.position.z;
        float dt = Mathf.Min(Time.deltaTime, 0.05f);

        while (_list.Count < maxVehicles)
            Spawn(false);

        for (int i = _list.Count - 1; i >= 0; i--)
        {
            var v = _list[i];
            if (!v.t)
            {
                _list.RemoveAt(i);
                continue;
            }

            Vector3 p = v.t.position;
            p.z += v.speed * dt;
            p.x = Mathf.Lerp(p.x, v.laneX, 1f - Mathf.Exp(-6f * dt));
            v.t.position = p;
            v.t.rotation = Quaternion.Euler(0f, v.opposite ? 180f : 0f, 0f);

            bool behind = p.z < pz - despawnBehind;
            bool tooFar = p.z > pz + spawnAhead + 80f;
            if (behind || tooFar)
            {
                Destroy(v.go);
                _list.RemoveAt(i);
            }
        }
    }

    void Spawn(bool initial)
    {
        var prefab = PickPrefab(out string kind);
        if (!prefab) return;

        bool opposite = Random.value < 0.12f;
        float laneX = opposite
            ? (Random.value > 0.5f ? -3.2f : -5.4f)
            : (Random.value > 0.5f ? 3.2f : 5.4f);

        float pz = player.position.z;
        float z = initial ? pz + 20f + Random.Range(0f, 70f) : pz + spawnAhead + Random.Range(0f, 40f);

        var go = Instantiate(prefab, new Vector3(laneX, 0f, z), Quaternion.Euler(0f, opposite ? 180f : 0f, 0f));
        if (!go.GetComponent<TrafficMarker>()) go.AddComponent<TrafficMarker>();
        try { go.tag = "Traffic"; } catch { /* create Tag Traffic in Editor */ }
        float baseSp = kind == "okada" ? 14f : kind == "keke" ? 11f : 9f;
        float speed = opposite ? -(baseSp + Random.Range(0f, 5f)) : baseSp + Random.Range(0f, 7f);

        _list.Add(new Veh
        {
            go = go,
            t = go.transform,
            speed = speed,
            laneX = laneX,
            opposite = opposite
        });
    }

    GameObject PickPrefab(out string kind)
    {
        float r = Random.value;
        if (r < 0.5f && kekePrefabs != null && kekePrefabs.Length > 0)
        {
            kind = "keke";
            return kekePrefabs[Random.Range(0, kekePrefabs.Length)];
        }
        if (r < 0.7f && okadaPrefabs != null && okadaPrefabs.Length > 0)
        {
            kind = "okada";
            return okadaPrefabs[Random.Range(0, okadaPrefabs.Length)];
        }
        if (carPrefabs != null && carPrefabs.Length > 0)
        {
            kind = "car";
            return carPrefabs[Random.Range(0, carPrefabs.Length)];
        }
        if (kekePrefabs != null && kekePrefabs.Length > 0)
        {
            kind = "keke";
            return kekePrefabs[0];
        }
        kind = "none";
        return null;
    }
}
